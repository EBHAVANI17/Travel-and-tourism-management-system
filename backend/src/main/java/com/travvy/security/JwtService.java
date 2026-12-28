package com.travvy.security;

import com.travvy.config.TravvyProperties;
import com.travvy.domain.Role;
import com.travvy.domain.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {
    public static final String COOKIE = "travvy_session";
    private static final Logger LOG = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey key;
    private final Duration ttl;
    private final boolean secureCookie;

    public JwtService(TravvyProperties props) {
        String secret = props.jwtSecret();
        if (secret == null || secret.length() < 32) {
            byte[] random = new byte[48];
            new SecureRandom().nextBytes(random);
            key = Keys.hmacShaKeyFor(random);
            LOG.warn("JWT_SECRET is not set (or shorter than 32 chars): using a random key. Sessions end on restart. Set JWT_SECRET in production.");
        } else {
            key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        }
        ttl = Duration.ofHours(Math.max(1, props.sessionHours()));
        secureCookie = props.cookieSecure();
    }

    public String issue(User u) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(u.getId()))
                .claim("role", u.getRole().name())
                .claim("name", u.getFullName())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(key)
                .compact();
    }

    public Optional<AuthUser> parse(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return Optional.of(new AuthUser(Long.parseLong(c.getSubject()), Role.valueOf(c.get("role", String.class)), c.get("name", String.class),
                    c.getIssuedAt() == null ? null : c.getIssuedAt().toInstant()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public ResponseCookie cookie(String token) {
        return ResponseCookie.from(COOKIE, token).httpOnly(true).secure(secureCookie).sameSite("Lax").path("/").maxAge(ttl).build();
    }

    public ResponseCookie clearCookie() {
        return ResponseCookie.from(COOKIE, "").httpOnly(true).secure(secureCookie).sameSite("Lax").path("/").maxAge(0).build();
    }
}

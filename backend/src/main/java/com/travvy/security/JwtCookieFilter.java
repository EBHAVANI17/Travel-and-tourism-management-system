package com.travvy.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/** Reads the session cookie and, if valid, signs the request in. */
public class JwtCookieFilter extends OncePerRequestFilter {
    private final JwtService jwt;
    private final SessionGuard guard;

    public JwtCookieFilter(JwtService jwt, SessionGuard guard) {
        this.jwt = jwt;
        this.guard = guard;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        Cookie[] cookies = req.getCookies();
        if (cookies != null) {
            for (Cookie c : cookies) {
                if (JwtService.COOKIE.equals(c.getName())) {
                    jwt.parse(c.getValue()).filter(u -> guard.valid(u.id(), u.issuedAt())).ifPresent(u -> SecurityContextHolder.getContext().setAuthentication(
                            new UsernamePasswordAuthenticationToken(u, null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + u.role().name())))));
                }
            }
        }
        chain.doFilter(req, res);
    }
}

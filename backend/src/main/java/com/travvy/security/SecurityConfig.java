package com.travvy.security;

import com.travvy.config.TravvyProperties;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

@Configuration
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, JwtService jwt, SessionGuard guard, TravvyProperties props) throws Exception {
        http
            .csrf(c -> c.disable()) // replaced by OriginCheckFilter + SameSite cookies (stateless JWT)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(b -> b.disable())
            .formLogin(f -> f.disable())
            .logout(l -> l.disable())
            .headers(h -> h
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN)))
            // write errors directly: forwarding to /error would lose the stateless login and turn a 403 into a 401
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> json(res, HttpStatus.UNAUTHORIZED, "Please sign in to continue."))
                .accessDeniedHandler((req, res, ex) -> json(res, HttpStatus.FORBIDDEN, "You don't have access to this.")))
            .authorizeHttpRequests(a -> a
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                // actuator lives on the internal management port (never published)
                .requestMatchers("/actuator/health/**", "/actuator/health", "/actuator/prometheus", "/actuator/info").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/**", "/api/inquiries").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/me", "/api/packages/**", "/api/meta/**", "/api/explore/**", "/api/agencies", "/api/agencies/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/rentals/nearby", "/api/rentals/featured", "/api/rentals/shops/**", "/api/rentals/vehicles/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/stays/nearby", "/api/stays/featured", "/api/stays/hotels/**", "/api/stays/rooms/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/payments/config").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/payments/webhook").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/partner/**").hasAnyRole("AGENCY", "ADMIN")
                .requestMatchers("/api/rental-partner/**").hasAnyRole("RENTAL", "ADMIN")
                .requestMatchers("/api/hotel-partner/**").hasAnyRole("HOTEL", "ADMIN")
                .requestMatchers("/api/payouts/**").hasAnyRole("AGENCY", "RENTAL", "HOTEL", "ADMIN")
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .addFilterBefore(new OriginCheckFilter(props.allowedOrigins()), UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(new JwtCookieFilter(jwt, guard), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    private static void json(HttpServletResponse res, HttpStatus status, String message) throws IOException {
        res.setStatus(status.value());
        res.setContentType("application/json");
        res.getWriter().write("{\"error\":\"" + message.replace("\"", "") + "\"}");
    }
}

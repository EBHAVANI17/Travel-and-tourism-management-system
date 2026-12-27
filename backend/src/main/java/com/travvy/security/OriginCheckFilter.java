package com.travvy.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Set;

/**
 * CSRF defence for cookie-based sessions: state-changing requests must be JSON and, when the browser
 * sends an Origin header, it must be one of ours. Together with SameSite=Lax cookies this blocks
 * cross-site form posts.
 */
public class OriginCheckFilter extends OncePerRequestFilter {
    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS");
    private final List<String> allowed;

    public OriginCheckFilter(List<String> allowed) { this.allowed = allowed; }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        if (!SAFE.contains(req.getMethod())) {
            String origin = req.getHeader("Origin");
            String type = req.getContentType();
            boolean json = type != null && type.toLowerCase().startsWith("application/json");
            boolean emptyBody = req.getContentLengthLong() <= 0 && type == null;
            if ((origin != null && !allowed.contains(origin)) || !(json || emptyBody)) {
                res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                res.setContentType("application/json");
                res.getWriter().write("{\"error\":\"Request blocked.\"}");
                return;
            }
        }
        chain.doFilter(req, res);
    }
}

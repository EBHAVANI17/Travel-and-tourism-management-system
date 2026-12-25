package com.travvy.web;

import com.travvy.model.User;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * One filter for: security headers, CSRF tokens on every POST, and login/role checks.
 * Registered in web.xml so it runs before everything else.
 */
public class SecurityFilter implements Filter {
    private static final SecureRandom RANDOM = new SecureRandom();
    public static final String CSRF = "csrfToken";

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;
        req.setCharacterEncoding("UTF-8");

        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        res.setHeader("Permissions-Policy", "geolocation=(), camera=(), microphone=()");
        res.setHeader("Content-Security-Policy",
                "default-src 'self'; img-src 'self' data: https://images.unsplash.com; " +
                "style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; " +
                "script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'");
        if (req.isSecure()) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

        String path = req.getRequestURI().substring(req.getContextPath().length());
        if (path.startsWith("/assets/") || path.startsWith("/images/")) {
            res.setHeader("Cache-Control", "public, max-age=86400");
            chain.doFilter(req, res);
            return;
        }

        HttpSession session = req.getSession();
        String token = (String) session.getAttribute(CSRF);
        if (token == null) {
            byte[] b = new byte[32];
            RANDOM.nextBytes(b);
            token = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
            session.setAttribute(CSRF, token);
        }

        if ("POST".equalsIgnoreCase(req.getMethod())) {
            String sent = req.getParameter("_csrf");
            if (sent == null || !MessageDigest.isEqual(sent.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
                res.sendError(HttpServletResponse.SC_FORBIDDEN, "Your session expired. Please go back, refresh the page and try again.");
                return;
            }
        }

        User user = (User) session.getAttribute(BaseServlet.USER);
        boolean needsLogin = path.startsWith("/bookings") || path.startsWith("/book") || path.startsWith("/reviews")
                || path.startsWith("/agency");
        if (needsLogin && user == null) {
            String next = "GET".equalsIgnoreCase(req.getMethod())
                    ? path + (req.getQueryString() != null ? "?" + req.getQueryString() : "")
                    : "/packages";
            res.sendRedirect(req.getContextPath() + "/login?next=" + URLEncoder.encode(next, StandardCharsets.UTF_8));
            return;
        }
        if (path.startsWith("/agency") && !user.isAgency()) {
            res.sendError(HttpServletResponse.SC_FORBIDDEN, "This area is for travel agency partners.");
            return;
        }
        chain.doFilter(req, res);
    }
}

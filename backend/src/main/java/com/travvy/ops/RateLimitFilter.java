package com.travvy.ops;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Fixed-window limits per client IP, in four buckets: sign-in/registration, the contact form,
 * other changes, and reads. Payment webhooks are never limited. Answers 429 with Retry-After.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {
    private record Bucket(String name, int limit, long windowMs) {}
    private static final class Window { long start; int count; }

    private final RateLimitProperties props;
    private final MeterRegistry metrics;
    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;
    private long lastSweep;

    @org.springframework.beans.factory.annotation.Autowired
    public RateLimitFilter(RateLimitProperties props, MeterRegistry metrics) { this(props, metrics, Clock.systemUTC()); }

    RateLimitFilter(RateLimitProperties props, MeterRegistry metrics, Clock clock) {
        this.props = props;
        this.metrics = metrics;
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        String p = req.getRequestURI();
        return !props.enabled() || !p.startsWith("/api/") || p.equals("/api/payments/webhook");
    }

    Bucket bucket(String method, String path) {
        boolean read = method.equals("GET") || method.equals("HEAD") || method.equals("OPTIONS");
        if (!read && (path.equals("/api/auth/login") || path.equals("/api/auth/register") || path.equals("/api/payouts/account")))
            return new Bucket("auth", props.authPer10Minutes(), 10 * 60_000L);
        if (!read && path.equals("/api/inquiries")) return new Bucket("contact", props.contactPerHour(), 60 * 60_000L);
        return read ? new Bucket("read", props.readsPerMinute(), 60_000L) : new Bucket("write", props.writesPerMinute(), 60_000L);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        Bucket b = bucket(req.getMethod(), req.getRequestURI());
        long retryAfterMs = take(b, req.getRemoteAddr());
        if (retryAfterMs > 0) {
            metrics.counter("travvy.rate_limited", "bucket", b.name()).increment();
            res.setStatus(429);
            res.setHeader("Retry-After", String.valueOf(Math.max(1, (retryAfterMs + 999) / 1000)));
            res.setContentType("application/json");
            res.getWriter().write(b.name().equals("auth")
                    ? "{\"error\":\"Too many attempts. Please wait a few minutes and try again.\"}"
                    : "{\"error\":\"You're going a little fast. Please wait a moment and try again.\"}");
            return;
        }
        chain.doFilter(req, res);
    }

    /** Counts one request; returns 0 when allowed, else milliseconds until the window resets. */
    long take(Bucket b, String ip) {
        long now = clock.millis();
        sweep(now);
        Window w = windows.computeIfAbsent(b.name() + "|" + ip, k -> new Window());
        synchronized (w) {
            if (now - w.start >= b.windowMs()) { w.start = now; w.count = 0; }
            if (w.count >= b.limit()) return b.windowMs() - (now - w.start);
            w.count++;
            return 0;
        }
    }

    /** Drops expired windows once a minute so memory stays small. */
    private void sweep(long now) {
        if (now - lastSweep < 60_000L) return;
        lastSweep = now;
        windows.entrySet().removeIf(e -> now - e.getValue().start > 60 * 60_000L);
    }
}

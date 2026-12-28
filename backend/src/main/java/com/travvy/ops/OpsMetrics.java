package com.travvy.ops;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Gauges for the things that need a human when they go wrong: messages that couldn't be sent,
 * a growing message queue, and refunds that are waiting. Read from the database at most every 15 seconds.
 */
@Component
public class OpsMetrics {
    private final JdbcTemplate jdbc;
    private final Map<String, long[]> cache = new ConcurrentHashMap<>();

    public OpsMetrics(JdbcTemplate jdbc, MeterRegistry registry) {
        this.jdbc = jdbc;
        gauge(registry, "travvy.outbox.pending", "Messages waiting to be sent",
                "SELECT COUNT(*) FROM notifications WHERE status = 'PENDING'");
        gauge(registry, "travvy.outbox.failed", "Messages that gave up after all retries",
                "SELECT COUNT(*) FROM notifications WHERE status = 'FAILED'");
        gauge(registry, "travvy.outbox.oldest_pending_seconds", "Age of the oldest waiting message",
                "SELECT COALESCE(EXTRACT(EPOCH FROM (now() - MIN(created_at)))::bigint, 0) FROM notifications WHERE status = 'PENDING'");
        gauge(registry, "travvy.refunds.pending", "Refunds not yet sent to the payment gateway",
                "SELECT COUNT(*) FROM payments WHERE status = 'REFUND_PENDING'");
        gauge(registry, "travvy.refunds.oldest_pending_seconds", "Age of the oldest waiting refund",
                "SELECT COALESCE(EXTRACT(EPOCH FROM (now() - MIN(COALESCE(paid_at, created_at))))::bigint, 0) FROM payments WHERE status = 'REFUND_PENDING'");
    }

    private void gauge(MeterRegistry registry, String name, String help, String sql) {
        Supplier<Number> read = () -> cached(sql);
        Gauge.builder(name, read).description(help).register(registry);
    }

    private long cached(String sql) {
        long now = System.currentTimeMillis();
        long[] v = cache.get(sql);
        if (v != null && now - v[1] < 15_000L) return v[0];
        long value;
        try {
            Long n = jdbc.queryForObject(sql, Long.class);
            value = n == null ? 0 : n;
        } catch (Exception e) {
            value = v == null ? 0 : v[0];
        }
        cache.put(sql, new long[]{value, now});
        return value;
    }
}

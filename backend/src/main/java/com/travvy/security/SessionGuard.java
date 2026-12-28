package com.travvy.security;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Session tokens are stateless, so this checks the few things that can end one early: the account was deleted,
 * or its owner chose "sign out everywhere". Results are cached for 30 seconds per user, so the check costs
 * at most one small query per user every 30 seconds; on other servers a change takes up to that long.
 */
@Component
public class SessionGuard {
    private static final long TTL_MS = 30_000L;
    private record State(boolean active, Instant validAfter, long checkedAt) {}

    private final JdbcTemplate jdbc;
    private final ConcurrentHashMap<Long, State> cache = new ConcurrentHashMap<>();

    public SessionGuard(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public boolean valid(long userId, Instant issuedAt) {
        long now = System.currentTimeMillis();
        State s = cache.get(userId);
        if (s == null || now - s.checkedAt() > TTL_MS) {
            s = load(userId, now);
            if (cache.size() > 50_000) cache.clear();
            cache.put(userId, s);
        }
        // tokens carry whole seconds; a token issued in the same second as the cut-off stays valid
        return s.active() && (s.validAfter() == null || issuedAt == null || !issuedAt.isBefore(s.validAfter().minusMillis(999)));
    }

    private State load(long userId, long now) {
        List<State> rows = jdbc.query("SELECT deleted_at, sessions_valid_after FROM users WHERE id = ?",
                (rs, i) -> {
                    Timestamp after = rs.getTimestamp("sessions_valid_after");
                    return new State(rs.getTimestamp("deleted_at") == null, after == null ? null : after.toInstant(), now);
                }, userId);
        return rows.isEmpty() ? new State(false, null, now) : rows.get(0);
    }

    /** Call after changing a user's sessions on this server so the change applies at once here. */
    public void forget(long userId) { cache.remove(userId); }
}

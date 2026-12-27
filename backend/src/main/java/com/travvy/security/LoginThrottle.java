package com.travvy.security;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;

/** In-memory brute-force guard: 5 failures locks a login name for 15 minutes (per app instance). */
@Component
public class LoginThrottle {
    private static final int MAX = 5;
    private static final long LOCK_MS = 15 * 60 * 1000L;
    private final ConcurrentHashMap<String, long[]> failures = new ConcurrentHashMap<>();
    private final Clock clock = Clock.systemUTC();

    private static String key(String login) { return login == null ? "" : login.trim().toLowerCase(); }

    public boolean locked(String login) {
        long[] v = failures.get(key(login));
        if (v == null) return false;
        if (clock.millis() - v[1] > LOCK_MS) { failures.remove(key(login)); return false; }
        return v[0] >= MAX;
    }

    public void fail(String login) {
        long now = clock.millis();
        failures.merge(key(login), new long[]{1, now}, (a, b) -> new long[]{a[0] + 1, now});
    }

    public void success(String login) { failures.remove(key(login)); }
}

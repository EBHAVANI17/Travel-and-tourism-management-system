package com.travvy.util;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/** In-memory brute-force protection: 5 failed logins locks a login name for 15 minutes. */
public final class LoginThrottle {
    private static final int MAX_FAILURES = 5;
    private static final long LOCK_SECONDS = 15 * 60;
    private static final ConcurrentHashMap<String, long[]> FAILURES = new ConcurrentHashMap<>();

    private LoginThrottle() {}

    private static String key(String login) { return login == null ? "" : login.toLowerCase(); }

    public static boolean locked(String login) {
        long[] v = FAILURES.get(key(login));
        if (v == null) return false;
        if (Instant.now().getEpochSecond() - v[1] > LOCK_SECONDS) {
            FAILURES.remove(key(login));
            return false;
        }
        return v[0] >= MAX_FAILURES;
    }

    public static void fail(String login) {
        long now = Instant.now().getEpochSecond();
        FAILURES.merge(key(login), new long[]{1, now}, (a, b) -> new long[]{a[0] + 1, now});
    }

    public static void success(String login) { FAILURES.remove(key(login)); }
}

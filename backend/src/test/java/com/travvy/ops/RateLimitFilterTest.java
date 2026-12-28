package com.travvy.ops;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimitFilterTest {
    private final AtomicLong now = new AtomicLong(1_000_000L);
    private final Clock clock = new Clock() {
        public ZoneOffset getZone() { return ZoneOffset.UTC; }
        public Clock withZone(java.time.ZoneId z) { return this; }
        public Instant instant() { return Instant.ofEpochMilli(now.get()); }
        public long millis() { return now.get(); }
    };
    private final RateLimitFilter filter = new RateLimitFilter(new RateLimitProperties(true, 5, 3, 2, 1), new SimpleMeterRegistry(), clock);

    private int call(String method, String path, String ip) throws Exception {
        var req = new MockHttpServletRequest(method, path);
        req.setRemoteAddr(ip);
        var res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        return res.getStatus();
    }

    @Test
    void limitsPerIpAndBucketThenResets() throws Exception {
        assertThat(call("POST", "/api/auth/login", "1.1.1.1")).isEqualTo(200);
        assertThat(call("POST", "/api/auth/login", "1.1.1.1")).isEqualTo(200);
        assertThat(call("POST", "/api/auth/login", "1.1.1.1")).isEqualTo(429);
        assertThat(call("POST", "/api/auth/login", "2.2.2.2")).isEqualTo(200);      // another IP
        assertThat(call("GET", "/api/packages", "1.1.1.1")).isEqualTo(200);         // another bucket
        assertThat(call("POST", "/api/inquiries", "1.1.1.1")).isEqualTo(200);
        assertThat(call("POST", "/api/inquiries", "1.1.1.1")).isEqualTo(429);
        now.addAndGet(10 * 60_000L);
        assertThat(call("POST", "/api/auth/login", "1.1.1.1")).isEqualTo(200);      // window over
    }

    @Test
    void neverLimitsWebhooksOrNonApi() throws Exception {
        for (int i = 0; i < 10; i++) {
            assertThat(call("POST", "/api/payments/webhook", "3.3.3.3")).isEqualTo(200);
            assertThat(call("GET", "/actuator/health", "3.3.3.3")).isEqualTo(200);
        }
    }

    @Test
    void tooManyRequestsCarriesRetryAfter() throws Exception {
        for (int i = 0; i < 3; i++) call("POST", "/api/bookings", "4.4.4.4");
        var req = new MockHttpServletRequest("POST", "/api/bookings");
        req.setRemoteAddr("4.4.4.4");
        var res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        assertThat(res.getStatus()).isEqualTo(429);
        assertThat(res.getHeader("Retry-After")).isEqualTo("60");
        assertThat(res.getContentAsString()).contains("wait a moment");
    }
}

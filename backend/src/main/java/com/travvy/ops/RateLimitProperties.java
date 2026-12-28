package com.travvy.ops;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Requests allowed per client IP. Limits are per app instance; put the site behind the HTTPS proxy so the IP is real. */
@ConfigurationProperties(prefix = "travvy.rate-limit")
public record RateLimitProperties(
        @DefaultValue("true") boolean enabled,
        @DefaultValue("600") int readsPerMinute,
        @DefaultValue("120") int writesPerMinute,
        @DefaultValue("20") int authPer10Minutes,
        @DefaultValue("5") int contactPerHour) {}

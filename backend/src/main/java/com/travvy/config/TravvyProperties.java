package com.travvy.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "travvy")
public record TravvyProperties(String jwtSecret, int sessionHours, boolean cookieSecure,
                               List<String> allowedOrigins, String adminEmail, String adminPassword) {}

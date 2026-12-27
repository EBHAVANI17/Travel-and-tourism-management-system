package com.travvy.payment;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Online payments. provider: {@code none} (pay the partner directly, the default), {@code demo} (a fake gateway for
 * local testing; no money moves) or {@code razorpay}. The webhook secret enables /api/payments/webhook.
 */
@ConfigurationProperties(prefix = "travvy.payments")
public record PaymentProperties(String provider, String razorpayKeyId, String razorpayKeySecret, String razorpayWebhookSecret) {
    public PaymentProperties {
        provider = provider == null || provider.isBlank() ? "none" : provider.trim().toLowerCase();
    }
}

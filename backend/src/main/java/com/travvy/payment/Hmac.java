package com.travvy.payment;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/** HMAC-SHA256 as Razorpay uses it for checkout and webhook signatures. */
public final class Hmac {
    private Hmac() {}

    public static String sha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Constant-time comparison, so a forged signature can't be guessed byte by byte. */
    public static boolean matches(String data, String secret, String signature) {
        if (signature == null || secret == null || secret.isBlank()) return false;
        return MessageDigest.isEqual(sha256Hex(data, secret).getBytes(StandardCharsets.UTF_8),
                signature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8));
    }
}

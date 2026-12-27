package com.travvy.payment;

import java.security.SecureRandom;
import java.util.HexFormat;

/**
 * A stand-in for local development and demos. It signs like Razorpay, so the same verification code runs,
 * but no money moves and nothing leaves the server.
 */
public class DemoGateway implements PaymentGateway {
    private final String secret;
    private final SecureRandom random = new SecureRandom();

    public DemoGateway(String secret) { this.secret = secret; }

    @Override public String name() { return "DEMO"; }

    @Override public String publicKey() { return "demo"; }

    @Override public String createOrder(long amountPaise, String receipt) { return "order_demo_" + id(); }

    @Override
    public boolean checkoutSignatureValid(String orderId, String paymentId, String signature) {
        return Hmac.matches(orderId + "|" + paymentId, secret, signature);
    }

    @Override public String refund(String paymentId, long amountPaise) { return "rfnd_demo_" + id(); }

    /** What the demo checkout returns after "paying". */
    public String[] pay(String orderId) {
        String paymentId = "pay_demo_" + id();
        return new String[]{paymentId, Hmac.sha256Hex(orderId + "|" + paymentId, secret)};
    }

    private String id() {
        byte[] b = new byte[7];
        random.nextBytes(b);
        return HexFormat.of().formatHex(b);
    }
}

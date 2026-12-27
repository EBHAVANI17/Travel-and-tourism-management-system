package com.travvy.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

/**
 * Razorpay (cards, UPI, netbanking, wallets in India) over its REST API. Orders are created server-side so the
 * amount can't be changed in the browser; payments must be set to auto-capture in the Razorpay dashboard.
 */
public class RazorpayGateway implements PaymentGateway {
    private static final String API = "https://api.razorpay.com/v1";
    private final String keyId, keySecret, auth;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper json = new ObjectMapper();

    public RazorpayGateway(String keyId, String keySecret) {
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.auth = "Basic " + Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
    }

    @Override public String name() { return "RAZORPAY"; }

    @Override public String publicKey() { return keyId; }

    @Override
    public String createOrder(long amountPaise, String receipt) throws Exception {
        return post("/orders", Map.of("amount", amountPaise, "currency", "INR", "receipt", receipt)).path("id").asText();
    }

    @Override
    public boolean checkoutSignatureValid(String orderId, String paymentId, String signature) {
        return Hmac.matches(orderId + "|" + paymentId, keySecret, signature);
    }

    @Override
    public String refund(String paymentId, long amountPaise) throws Exception {
        return post("/payments/" + paymentId + "/refund", Map.of("amount", amountPaise)).path("id").asText();
    }

    private JsonNode post(String path, Map<String, Object> body) throws Exception {
        HttpRequest req = HttpRequest.newBuilder(URI.create(API + path)).timeout(Duration.ofSeconds(20))
                .header("Authorization", auth).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        JsonNode node = json.readTree(res.body() == null || res.body().isBlank() ? "{}" : res.body());
        if (res.statusCode() >= 300)
            throw new IllegalStateException("Razorpay " + res.statusCode() + ": " + node.path("error").path("description").asText("no details"));
        return node;
    }
}

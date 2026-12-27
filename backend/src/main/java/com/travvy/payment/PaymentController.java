package com.travvy.payment;

import com.travvy.booking.BookingKind;
import com.travvy.payment.PaymentDto.*;
import com.travvy.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService payments;

    public PaymentController(PaymentService payments) { this.payments = payments; }

    @GetMapping("/config")
    public PayConfig config() { return payments.config(); }

    @PostMapping("/orders")
    public OrderView order(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody OrderRequest r) { return payments.createOrder(u, r); }

    @PostMapping("/verify")
    public PaymentView verify(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody VerifyRequest r) { return payments.verify(u, r); }

    @PostMapping("/demo/pay")
    public DemoPayResult demoPay(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody DemoPayRequest r) { return payments.demoPay(u, r); }

    @GetMapping("/status")
    public ResponseEntity<PaymentView> status(@AuthenticationPrincipal AuthUser u, @RequestParam BookingKind kind, @RequestParam long bookingId) {
        PaymentView v = payments.status(u, kind, bookingId);
        return v == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(v);
    }

    /** Razorpay server-to-server events; authenticated by signature, not by session. */
    @PostMapping("/webhook")
    public Map<String, String> webhook(@RequestBody String body, @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        payments.webhook(body, signature);
        return Map.of("status", "ok");
    }
}

package com.travvy.payout;

import com.travvy.payout.PayoutDto.*;
import com.travvy.security.AuthUser;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** /api/payouts is for partners, /api/admin/payouts for admins (see SecurityConfig). */
@RestController
public class PayoutController {
    private final PayoutService payouts;

    public PayoutController(PayoutService payouts) { this.payouts = payouts; }

    @GetMapping("/api/payouts")
    public Mine mine(@AuthenticationPrincipal AuthUser u) { return payouts.mine(u); }

    @PutMapping("/api/payouts/account")
    public AccountView account(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody AccountForm f) { return payouts.saveAccount(u, f); }

    @GetMapping("/api/payouts/{id}")
    public PayoutDetail detail(@AuthenticationPrincipal AuthUser u, @PathVariable long id) { return payouts.detail(u, id); }

    @GetMapping("/api/admin/payouts")
    public AdminOverview overview() { return payouts.overview(); }

    @PostMapping("/api/admin/payouts/partners/{partnerId}")
    public Map<String, Long> create(@AuthenticationPrincipal AuthUser u, @PathVariable long partnerId) { return Map.of("id", payouts.create(u, partnerId)); }

    @GetMapping("/api/admin/payouts/{id}/bank-details")
    public ResponseEntity<Map<String, String>> bankDetails(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(payouts.bankDetails(u, id));
    }

    @PostMapping("/api/admin/payouts/{id}/sent")
    public Map<String, Boolean> sent(@AuthenticationPrincipal AuthUser u, @PathVariable long id, @Valid @RequestBody SentForm f) {
        payouts.markSent(u, id, f.reference());
        return Map.of("ok", true);
    }

    @PostMapping("/api/admin/payouts/{id}/cancel")
    public Map<String, Boolean> cancel(@AuthenticationPrincipal AuthUser u, @PathVariable long id) {
        payouts.cancel(u, id);
        return Map.of("ok", true);
    }

    @PostMapping("/api/admin/payouts/payments/{paymentId}/hold")
    public Map<String, Boolean> hold(@AuthenticationPrincipal AuthUser u, @PathVariable long paymentId) { return Map.of("held", payouts.toggleHold(u, paymentId)); }
}

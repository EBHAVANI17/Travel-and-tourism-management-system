package com.travvy.ops;

import com.travvy.notify.Senders;
import com.travvy.payment.PaymentService;
import com.travvy.web.ApiException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** What an admin needs to keep messages and refunds flowing: counts, the failures, and ways to fix them. */
@RestController
@RequestMapping("/api/admin/ops")
public class AdminOpsController {
    private final JdbcTemplate jdbc;
    private final Senders senders;
    private final PaymentService payments;

    public AdminOpsController(JdbcTemplate jdbc, Senders senders, PaymentService payments) {
        this.jdbc = jdbc;
        this.senders = senders;
        this.payments = payments;
    }

    public record RefundRequest(String refundId) {}

    @GetMapping
    public Map<String, Object> overview() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("emailMode", senders.emailMode());
        out.put("smsMode", senders.smsMode());
        out.put("paymentProvider", payments.providerName());
        out.put("counts", jdbc.queryForMap("""
                SELECT (SELECT COUNT(*) FROM notifications WHERE status = 'PENDING') AS "messagesPending",
                       (SELECT COUNT(*) FROM notifications WHERE status = 'FAILED') AS "messagesFailed",
                       (SELECT COUNT(*) FROM notifications WHERE status = 'SENT' AND sent_at > now() - interval '24 hours') AS "messagesSent24h",
                       (SELECT COUNT(*) FROM payments WHERE status = 'PAID' AND paid_at > now() - interval '24 hours') AS "paid24h",
                       (SELECT COALESCE(SUM(amount_paise), 0) FROM payments WHERE status = 'PAID' AND paid_at > now() - interval '24 hours') AS "paidPaise24h",
                       (SELECT COUNT(*) FROM payments WHERE status = 'REFUND_PENDING') AS "refundsPending"
                """));
        out.put("failedMessages", jdbc.queryForList("""
                SELECT id, channel, recipient, subject, attempts, last_error AS "lastError", created_at AS "createdAt"
                FROM notifications WHERE status = 'FAILED' ORDER BY created_at DESC LIMIT 50"""));
        out.put("refundsWaiting", jdbc.queryForList("""
                SELECT id, booking_kind AS "bookingKind", booking_id AS "bookingId", amount_paise AS "amountPaise", provider,
                       payment_id AS "paymentId", note, COALESCE(paid_at, created_at) AS "since"
                FROM payments WHERE status = 'REFUND_PENDING' ORDER BY id LIMIT 50"""));
        return out;
    }

    /** Puts failed messages back in the queue (one, or all with id "all"). */
    @PostMapping("/messages/{id}/retry")
    @Transactional
    public Map<String, Integer> retry(@PathVariable String id) {
        String sql = "UPDATE notifications SET status = 'PENDING', attempts = 0, next_attempt_at = now() WHERE status = 'FAILED'";
        int n;
        if (id.equals("all")) n = jdbc.update(sql);
        else {
            long nid;
            try { nid = Long.parseLong(id); } catch (NumberFormatException e) { throw ApiException.notFound(); }
            n = jdbc.update(sql + " AND id = ?", nid);
            if (n == 0) throw new ApiException(HttpStatus.NOT_FOUND, "That message isn't in the failed list.");
        }
        return Map.of("queued", n);
    }

    @PostMapping("/payments/{id}/refunded")
    public Map<String, Boolean> refundedByHand(@PathVariable long id, @RequestBody RefundRequest r) {
        payments.markRefundedManually(id, r.refundId());
        return Map.of("ok", true);
    }

}

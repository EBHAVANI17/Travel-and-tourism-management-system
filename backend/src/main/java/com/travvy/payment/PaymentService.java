package com.travvy.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travvy.booking.BookingDirectory;
import com.travvy.booking.BookingKind;
import com.travvy.booking.BookingSummary;
import com.travvy.config.TravvyProperties;
import com.travvy.notify.Notifier;
import com.travvy.payment.PaymentDto.*;
import com.travvy.payout.PayoutProperties;
import com.travvy.security.AuthUser;
import com.travvy.web.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Online payment for any booking. The order amount is set here from the booking, never by the browser; a payment
 * only counts once its signature checks out (checkout) or a signed webhook says so. Money that arrives for a
 * booking that was cancelled meanwhile is refunded automatically, as is the payment of a booking cancelled later.
 */
@Service
public class PaymentService {
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private final PaymentRepository payments;
    private final BookingDirectory directory;
    private final Notifier notifier;
    private final PaymentProperties props;
    private final PayoutProperties payouts;
    private final PaymentGateway gateway; // null when online payment is off
    private final ObjectMapper json = new ObjectMapper();

    public PaymentService(PaymentRepository payments, BookingDirectory directory, Notifier notifier,
                          PaymentProperties props, PayoutProperties payouts, TravvyProperties app) {
        this.payouts = payouts;
        this.payments = payments;
        this.directory = directory;
        this.notifier = notifier;
        this.props = props;
        this.gateway = switch (blank(props.provider()) ? "none" : props.provider().trim().toLowerCase(java.util.Locale.ROOT)) {
            case "none" -> null;
            case "demo" -> new DemoGateway(Hmac.sha256Hex("travvy-demo-gateway", app.jwtSecret()));
            case "razorpay" -> {
                if (blank(props.razorpayKeyId()) || blank(props.razorpayKeySecret()))
                    throw new IllegalStateException("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required when PAYMENT_PROVIDER=razorpay");
                yield new RazorpayGateway(props.razorpayKeyId().trim(), props.razorpayKeySecret().trim());
            }
            default -> throw new IllegalStateException("PAYMENT_PROVIDER must be none, demo or razorpay");
        };
        log.info("Online payments: {}", gateway == null ? "off (pay the partner directly)" : gateway.name());
    }

    public PayConfig config() {
        return gateway == null ? new PayConfig(false, null, null) : new PayConfig(true, gateway.name(), gateway.publicKey());
    }

    private PaymentGateway gateway() {
        if (gateway == null) throw new ApiException(HttpStatus.NOT_FOUND, "Online payment isn't available. Please pay the partner directly.");
        return gateway;
    }

    // ------------------------------------------------------------------ traveller checkout

    @Transactional
    public OrderView createOrder(AuthUser u, OrderRequest r) {
        PaymentGateway gw = gateway();
        BookingSummary b = directory.find(r.kind(), r.bookingId()).filter(x -> x.travellerId() == u.id()).orElseThrow(ApiException::notFound);
        if (!b.payable()) throw new ApiException(HttpStatus.CONFLICT, "This booking can't be paid online any more.");
        long paise = b.amount().movePointRight(2).longValueExact();
        Optional<Payment> live = payments.lockLive(b.kind(), b.id());
        if (live.isPresent() && live.get().getStatus() == Payment.Status.PAID)
            throw new ApiException(HttpStatus.CONFLICT, "This booking is already paid.");
        Payment p = live.filter(x -> x.getAmountPaise() == paise && x.getProvider().equals(gw.name())).orElse(null);
        if (p == null) { // first attempt, or the old order no longer fits
            live.ifPresent(x -> { x.voided("Replaced by a new order"); payments.flush(); });
            String orderId;
            try {
                orderId = gw.createOrder(paise, b.reference());
            } catch (Exception e) {
                log.warn("Creating a {} order for {} failed: {}", gw.name(), b.reference(), e.getMessage());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "The payment service didn't respond. Please try again in a minute.");
            }
            p = payments.save(new Payment(u.id(), b.kind(), b.id(), paise, gw.name(), orderId));
        }
        String phone = com.travvy.notify.Notifier.phone(b.travellerPhone());
        return new OrderView(p.getOrderId(), paise, "INR", gw.name(), gw.publicKey(), b.reference(),
                b.item() + " · " + b.partnerName(), b.travellerName(), b.travellerEmail(), phone);
    }

    @Transactional
    public PaymentView verify(AuthUser u, VerifyRequest r) {
        PaymentGateway gw = gateway();
        Payment p = payments.lockByOrderId(r.orderId()).filter(x -> x.getUserId() == u.id()).orElseThrow(ApiException::notFound);
        if (!gw.name().equals(p.getProvider()) || !gw.checkoutSignatureValid(r.orderId(), r.paymentId(), r.signature()))
            throw ApiException.bad("We couldn't verify this payment. If money was taken, it is refunded automatically; please contact support.");
        settle(p, r.paymentId(), "checkout");
        return view(p);
    }

    /** Demo gateway only: "pays" an order the way a real checkout would. */
    @Transactional(readOnly = true)
    public DemoPayResult demoPay(AuthUser u, DemoPayRequest r) {
        if (!(gateway instanceof DemoGateway demo)) throw ApiException.notFound();
        Payment p = payments.findByOrderId(r.orderId()).filter(x -> x.getUserId() == u.id()).orElseThrow(ApiException::notFound);
        String[] paid = demo.pay(p.getOrderId());
        return new DemoPayResult(p.getOrderId(), paid[0], paid[1]);
    }

    @Transactional(readOnly = true)
    public PaymentView status(AuthUser u, BookingKind kind, long bookingId) {
        directory.find(kind, bookingId).filter(x -> x.travellerId() == u.id()).orElseThrow(ApiException::notFound);
        return payments.settled(kind, List.of(bookingId)).stream().max(Comparator.comparingInt(PaymentService::rank)).map(this::view).orElse(null);
    }

    // ------------------------------------------------------------------ Razorpay webhook

    /** Razorpay calls this server-to-server. The body must carry a valid signature made with the webhook secret. */
    @Transactional
    public void webhook(String body, String signature) {
        if (blank(props.razorpayWebhookSecret())) throw ApiException.notFound();
        if (!Hmac.matches(body, props.razorpayWebhookSecret(), signature)) throw ApiException.bad("Invalid signature.");
        JsonNode event;
        try {
            event = json.readTree(body);
        } catch (Exception e) {
            throw ApiException.bad("Invalid JSON.");
        }
        String type = event.path("event").asText();
        JsonNode pay = event.path("payload").path("payment").path("entity");
        switch (type) {
            case "payment.captured", "order.paid" -> payments.lockByOrderId(pay.path("order_id").asText()).ifPresentOrElse(p -> {
                if (pay.path("amount").asLong() != p.getAmountPaise()) {
                    log.warn("Webhook amount {} differs from order {} ({})", pay.path("amount").asLong(), p.getOrderId(), p.getAmountPaise());
                    p.refundNeeded(pay.path("id").asText(), "Amount didn't match the order");
                } else settle(p, pay.path("id").asText(), "webhook");
            }, () -> log.info("Webhook {} for an unknown order, ignored", type));
            case "payment.failed" -> payments.lockByOrderId(pay.path("order_id").asText())
                    .filter(p -> p.getStatus() == Payment.Status.CREATED)
                    .ifPresent(p -> p.note("Last attempt failed: " + pay.path("error_description").asText("no reason given")));
            default -> log.debug("Webhook {} ignored", type);
        }
    }

    // ------------------------------------------------------------------ settlement and refunds

    /** Marks an order paid exactly once (checkout and webhook may both arrive), or queues a refund if the booking can't take it. */
    private void settle(Payment p, String paymentId, String via) {
        switch (p.getStatus()) {
            case PAID, REFUND_PENDING, REFUNDED -> {
                if (!paymentId.equals(p.getPaymentId())) log.warn("Order {} already settled with another payment ({})", p.getOrderId(), via);
            }
            case VOID -> p.refundNeeded(paymentId, "Paid after the order was replaced or the booking was cancelled");
            case CREATED -> {
                BookingSummary b = directory.find(p.getBookingKind(), p.getBookingId()).orElseThrow();
                if (b.payable()) {
                    p.paid(paymentId, payouts.commissionBp());
                    notifier.paid(b, p.getAmountPaise(), paymentId);
                } else p.refundNeeded(paymentId, "Paid after the booking was cancelled");
            }
        }
    }

    /**
     * Call when a booking is cancelled (by anyone), in the same transaction. Closes an open order and queues a
     * refund for a payment. @return true if a refund was queued
     */
    @Transactional
    public boolean onCancelled(BookingKind kind, long bookingId) {
        return payments.lockLive(kind, bookingId).map(p -> {
            if (p.getStatus() == Payment.Status.PAID) {
                if (payments.inPayout(p.getId())) throw new ApiException(HttpStatus.CONFLICT,
                        "This booking is finished and its payment has gone to the partner, so it can't be cancelled. Please contact support.");
                p.refundNeeded(null, "Booking cancelled");
                return true;
            }
            p.voided("Booking cancelled");
            return false;
        }).orElse(false);
    }

    /** Sends queued refunds to the gateway. Run by the scheduler; tests call it directly. @return refunds sent */
    @Transactional
    public int processRefunds() {
        int done = 0;
        for (Payment p : payments.lockRefundsDue(10)) {
            if (gateway == null || !gateway.name().equals(p.getProvider()) || p.getPaymentId() == null) {
                p.note("Refund waiting: " + (p.getPaymentId() == null ? "no payment id" : p.getProvider() + " is not configured"));
                continue;
            }
            try {
                String refundId = gateway.refund(p.getPaymentId(), p.getAmountPaise());
                p.refunded(refundId);
                directory.find(p.getBookingKind(), p.getBookingId()).ifPresent(b -> notifier.refunded(b, p.getAmountPaise(), refundId));
                done++;
            } catch (Exception e) {
                p.note("Refund failed, will retry: " + e.getMessage());
                log.warn("Refund for payment {} failed: {}", p.getId(), e.getMessage());
            }
        }
        return done;
    }

    /** An admin refunded this payment by hand in the gateway's dashboard: record it and tell the traveller. */
    @Transactional
    public void markRefundedManually(long paymentId, String refundId) {
        Payment p = payments.findById(paymentId).orElseThrow(ApiException::notFound);
        if (p.getStatus() != Payment.Status.REFUND_PENDING) throw new ApiException(HttpStatus.CONFLICT, "This payment isn't waiting for a refund.");
        String id = refundId == null || refundId.isBlank() ? "manual" : refundId.trim();
        if (id.length() > 60) throw ApiException.bad("Refund ID is too long.");
        p.refunded(id);
        p.note("Refunded by hand in the gateway dashboard");
        directory.find(p.getBookingKind(), p.getBookingId()).ifPresent(b -> notifier.refunded(b, p.getAmountPaise(), id));
    }

    public String providerName() { return gateway == null ? "OFF" : gateway.name(); }

    /** Payment state per booking id, for booking lists: PAID, REFUNDING or REFUNDED (absent = not paid online). */
    @Transactional(readOnly = true)
    public Map<Long, String> states(BookingKind kind, Collection<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        Map<Long, Payment> best = new HashMap<>();
        for (Payment p : payments.settled(kind, ids))
            best.merge(p.getBookingId(), p, (a, c) -> rank(a) >= rank(c) ? a : c);
        Map<Long, String> out = new HashMap<>();
        best.forEach((id, p) -> out.put(id, label(p)));
        return out;
    }

    public String state(BookingKind kind, long id) { return states(kind, List.of(id)).get(id); }

    private static int rank(Payment p) {
        return switch (p.getStatus()) { case PAID -> 3; case REFUND_PENDING -> 2; case REFUNDED -> 1; default -> 0; };
    }

    private static String label(Payment p) {
        return switch (p.getStatus()) { case PAID -> "PAID"; case REFUND_PENDING -> "REFUNDING"; case REFUNDED -> "REFUNDED"; default -> null; };
    }

    private PaymentView view(Payment p) {
        String ref = directory.find(p.getBookingKind(), p.getBookingId()).map(BookingSummary::reference).orElse(null);
        return new PaymentView(ref, label(p), p.getAmountPaise(), p.getPaymentId(), p.getPaidAt());
    }

    private static boolean blank(String s) { return s == null || s.isBlank(); }
}

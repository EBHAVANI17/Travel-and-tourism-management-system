package com.travvy.payment;

import com.travvy.booking.BookingKind;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "payments")
public class Payment {
    public enum Status { CREATED, PAID, REFUND_PENDING, REFUNDED, VOID }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private long userId;
    @Enumerated(EnumType.STRING)
    private BookingKind bookingKind;
    private long bookingId;
    private long amountPaise;
    private String currency = "INR";
    private String provider;
    private String orderId;
    private String paymentId;
    private String refundId;
    @Enumerated(EnumType.STRING)
    private Status status = Status.CREATED;
    private String note;
    private int commissionBp;
    @Column(insertable = false, updatable = false)
    private Instant createdAt;
    private Instant paidAt;
    private Instant refundedAt;

    protected Payment() {}

    public Payment(long userId, BookingKind kind, long bookingId, long amountPaise, String provider, String orderId) {
        this.userId = userId;
        this.bookingKind = kind;
        this.bookingId = bookingId;
        this.amountPaise = amountPaise;
        this.provider = provider;
        this.orderId = orderId;
    }

    /** @param commissionBp Travvy's fee in hundredths of a percent, fixed from now on */
    public void paid(String paymentId, int commissionBp) {
        this.commissionBp = commissionBp;
        this.paymentId = paymentId;
        this.status = Status.PAID;
        this.paidAt = Instant.now();
    }

    /** Money came in for a booking that can't use it (cancelled meanwhile): give it back. */
    public void refundNeeded(String paymentId, String why) {
        if (paymentId != null) this.paymentId = paymentId;
        if (paidAt == null) paidAt = Instant.now();
        this.status = Status.REFUND_PENDING;
        this.note = why;
    }

    public void refunded(String refundId) {
        this.refundId = refundId;
        this.status = Status.REFUNDED;
        this.refundedAt = Instant.now();
    }

    public void voided(String why) {
        this.status = Status.VOID;
        this.note = why;
    }

    public void note(String n) { this.note = n == null ? null : n.length() > 255 ? n.substring(0, 255) : n; }

    public Long getId() { return id; }
    public long getUserId() { return userId; }
    public BookingKind getBookingKind() { return bookingKind; }
    public long getBookingId() { return bookingId; }
    public long getAmountPaise() { return amountPaise; }
    public String getCurrency() { return currency; }
    public String getProvider() { return provider; }
    public String getOrderId() { return orderId; }
    public String getPaymentId() { return paymentId; }
    public String getRefundId() { return refundId; }
    public Status getStatus() { return status; }
    public String getNote() { return note; }
    public Instant getPaidAt() { return paidAt; }
}

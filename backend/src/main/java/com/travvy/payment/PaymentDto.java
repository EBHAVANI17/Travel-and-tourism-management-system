package com.travvy.payment;

import com.travvy.booking.BookingKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class PaymentDto {
    private PaymentDto() {}

    public record PayConfig(boolean enabled, String provider, String keyId) {}

    public record OrderRequest(@NotNull(message = "Which booking?") BookingKind kind, @NotNull(message = "Which booking?") Long bookingId) {}

    /** What the browser checkout needs. Prefill only carries the signed-in traveller's own details. */
    public record OrderView(String orderId, long amountPaise, String currency, String provider, String keyId, String reference,
                            String description, String name, String email, String contact) {}

    public record VerifyRequest(@NotBlank @Size(max = 64) String orderId, @NotBlank @Size(max = 64) String paymentId,
                                @NotBlank @Size(max = 128) String signature) {}

    public record DemoPayRequest(@NotBlank @Size(max = 64) String orderId) {}

    public record DemoPayResult(String orderId, String paymentId, String signature) {}

    /** PAID, REFUNDING or REFUNDED. */
    public record PaymentView(String reference, String status, long amountPaise, String paymentId, Instant paidAt) {}
}

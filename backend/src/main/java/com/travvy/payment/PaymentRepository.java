package com.travvy.payment;

import com.travvy.booking.BookingKind;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.orderId = :orderId")
    Optional<Payment> lockByOrderId(String orderId);

    Optional<Payment> findByOrderId(String orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.bookingKind = :kind and p.bookingId = :bookingId and p.status in ('CREATED', 'PAID')")
    Optional<Payment> lockLive(BookingKind kind, long bookingId);

    @Query("select p from Payment p where p.bookingKind = :kind and p.bookingId in :ids and p.status in ('PAID', 'REFUND_PENDING', 'REFUNDED')")
    List<Payment> settled(BookingKind kind, Collection<Long> ids);

    /** Is this payment in a payout to the partner that was sent or is about to be? */
    @Query(value = "SELECT EXISTS (SELECT 1 FROM payout_items WHERE payment_id = :paymentId AND NOT released)", nativeQuery = true)
    boolean inPayout(long paymentId);

    @Query(value = "SELECT * FROM payments WHERE status = 'REFUND_PENDING' ORDER BY id LIMIT :limit FOR UPDATE SKIP LOCKED", nativeQuery = true)
    List<Payment> lockRefundsDue(int limit);
}

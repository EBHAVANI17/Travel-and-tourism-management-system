package com.travvy.repo;

import com.travvy.domain.StayBooking;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StayBookingRepository extends JpaRepository<StayBooking, Long> {
    /** Pending or confirmed bookings of a room type that share at least one night with [checkIn, checkOut). */
    @Query("""
            select b from StayBooking b
            where b.room.id = ?1 and b.status in (com.travvy.domain.BookingStatus.PENDING, com.travvy.domain.BookingStatus.CONFIRMED)
              and b.checkIn < ?3 and b.checkOut > ?2""")
    List<StayBooking> overlapping(long roomId, LocalDate checkIn, LocalDate checkOut);

    @EntityGraph(attributePaths = {"room", "room.hotel", "user"})
    List<StayBooking> findByUserIdOrderByCheckInDesc(long userId);

    @EntityGraph(attributePaths = {"room", "room.hotel", "user"})
    @Query("select b from StayBooking b where b.room.hotel.id in ?1 order by b.checkIn desc")
    List<StayBooking> findByHotels(Collection<Long> hotelIds);

    @EntityGraph(attributePaths = {"room", "room.hotel", "user"})
    @Query("select b from StayBooking b where b.id = ?1")
    Optional<StayBooking> findWithDetails(long id);
}

package com.travvy.repo;

import com.travvy.domain.VehicleBooking;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface VehicleBookingRepository extends JpaRepository<VehicleBooking, Long> {
    /** Units already held (pending or confirmed) for a vehicle during [start, end). */
    @Query("""
            select coalesce(sum(b.units), 0) from VehicleBooking b
            where b.vehicle.id = ?1 and b.status in (com.travvy.domain.BookingStatus.PENDING, com.travvy.domain.BookingStatus.CONFIRMED)
              and b.startAt < ?3 and b.endAt > ?2""")
    long unitsHeld(long vehicleId, Instant start, Instant end);

    @EntityGraph(attributePaths = {"vehicle", "vehicle.shop", "user"})
    List<VehicleBooking> findByUserIdOrderByStartAtDesc(long userId);

    @EntityGraph(attributePaths = {"vehicle", "vehicle.shop", "user"})
    @Query("select b from VehicleBooking b where b.vehicle.shop.id in ?1 order by b.startAt desc")
    List<VehicleBooking> findByShops(Collection<Long> shopIds);

    @EntityGraph(attributePaths = {"vehicle", "vehicle.shop", "user"})
    @Query("select b from VehicleBooking b where b.id = ?1")
    java.util.Optional<VehicleBooking> findWithDetails(long id);
}

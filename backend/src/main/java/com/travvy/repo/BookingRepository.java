package com.travvy.repo;

import com.travvy.domain.Booking;
import com.travvy.domain.BookingStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    @EntityGraph(attributePaths = {"tourPackage", "user"})
    List<Booking> findByUserIdOrderByTravelDateDesc(Long userId);

    @EntityGraph(attributePaths = {"tourPackage", "user"})
    List<Booking> findByTourPackageAgencyIdOrderByCreatedAtDesc(Long agencyId);

    @EntityGraph(attributePaths = {"tourPackage", "user"})
    List<Booking> findAllByOrderByCreatedAtDesc();

    boolean existsByUserIdAndTourPackageIdAndStatusNot(Long userId, Long packageId, BookingStatus status);

    @Query("select coalesce(sum(b.travelers), 0) from Booking b where b.status <> com.travvy.domain.BookingStatus.CANCELLED")
    long totalTravellers();
}

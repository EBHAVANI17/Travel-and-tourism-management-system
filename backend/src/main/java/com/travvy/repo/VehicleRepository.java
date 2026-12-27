package com.travvy.repo;

import com.travvy.domain.Vehicle;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    @Query("select v from Vehicle v where v.shop.id in ?1 and v.active = true order by v.pricePerDay")
    List<Vehicle> findActiveByShops(Collection<Long> shopIds);

    @Query("select v from Vehicle v where v.shop.id in ?1 order by v.shop.id, v.type, v.model")
    List<Vehicle> findAllByShops(Collection<Long> shopIds);

    /** Locks the vehicle row so two travellers can't both take the last unit at the same moment. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Vehicle v join fetch v.shop where v.id = ?1")
    Optional<Vehicle> findForUpdate(long id);
}

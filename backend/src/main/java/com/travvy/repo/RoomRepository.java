package com.travvy.repo;

import com.travvy.domain.Room;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {
    @Query("select r from Room r where r.hotel.id in ?1 and r.active = true order by r.pricePerNight")
    List<Room> findActiveByHotels(Collection<Long> hotelIds);

    @Query("select r from Room r where r.hotel.id in ?1 order by r.hotel.id, r.pricePerNight")
    List<Room> findAllByHotels(Collection<Long> hotelIds);

    /** Locks the room type so two guests can't both take the last room at the same moment. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r join fetch r.hotel where r.id = ?1")
    Optional<Room> findForUpdate(long id);
}

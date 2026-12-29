package com.travvy.repo;

import com.travvy.domain.Hotel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface HotelRepository extends JpaRepository<Hotel, Long> {
    @Query("select h from Hotel h where h.active = true and h.lat between ?1 and ?2 and h.lng between ?3 and ?4")
    List<Hotel> findInBox(double minLat, double maxLat, double minLng, double maxLng);

    @Query("select h from Hotel h where h.active = true and h.verified = true and h.imageUrl is not null order by h.id desc")
    List<Hotel> findFeatured(org.springframework.data.domain.Pageable page);

    List<Hotel> findByOwnerIdOrderByNameAsc(long ownerId);

    @Query("select h from Hotel h join fetch h.owner order by h.verified asc, h.city asc, h.name asc")
    List<Hotel> findAllWithOwner();
}

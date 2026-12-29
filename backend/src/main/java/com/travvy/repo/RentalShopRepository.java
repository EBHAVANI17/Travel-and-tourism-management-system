package com.travvy.repo;

import com.travvy.domain.RentalShop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RentalShopRepository extends JpaRepository<RentalShop, Long> {
    @Query("select s from RentalShop s where s.active = true and s.lat between ?1 and ?2 and s.lng between ?3 and ?4")
    List<RentalShop> findInBox(double minLat, double maxLat, double minLng, double maxLng);

    @Query("select s from RentalShop s where s.active = true and s.verified = true order by s.id desc")
    List<RentalShop> findFeatured(org.springframework.data.domain.Pageable page);

    List<RentalShop> findByOwnerIdOrderByNameAsc(long ownerId);

    @Query("select s from RentalShop s join fetch s.owner order by s.verified asc, s.city asc, s.name asc")
    List<RentalShop> findAllWithOwner();
}

package com.travvy.repo;

import com.travvy.domain.Place;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PlaceRepository extends JpaRepository<Place, Long> {

    /** Cheap rectangular pre-filter on the (lat, lng) index; exact distance is computed afterwards. */
    @Query("select p from Place p where p.active = true and p.lat between ?1 and ?2 and p.lng between ?3 and ?4")
    List<Place> findInBox(double minLat, double maxLat, double minLng, double maxLng);

    List<Place> findByActiveTrueAndStartPointTrueOrderByCityAscNameAsc();

    List<Place> findAllByOrderByCityAscNameAsc();

    @Query("select distinct p.city from Place p where p.active = true order by p.city")
    List<String> activeCities();
}

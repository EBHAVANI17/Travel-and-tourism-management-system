package com.travvy.repo;

import com.travvy.domain.TourPackage;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PackageRepository extends JpaRepository<TourPackage, Long>, JpaSpecificationExecutor<TourPackage> {
    @Query("select distinct p.category from TourPackage p where p.active = true order by p.category")
    List<String> activeCategories();

    @Query("select count(distinct p.location) from TourPackage p where p.active = true")
    long activeDestinations();

    long countByActiveTrue();

    @EntityGraph(attributePaths = "agency")
    List<TourPackage> findByAgencyIdOrderByCreatedAtDesc(Long agencyId);

    @EntityGraph(attributePaths = "agency")
    List<TourPackage> findAllByOrderByCreatedAtDesc();
}

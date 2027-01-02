package com.travvy.repo;

import com.travvy.domain.Review;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    @EntityGraph(attributePaths = "user")
    List<Review> findByTourPackageIdOrderByCreatedAtDesc(Long packageId);

    @EntityGraph(attributePaths = {"user", "tourPackage"})
    List<Review> findByRatingGreaterThanEqualOrderByCreatedAtDesc(int rating, Pageable page);

    @EntityGraph(attributePaths = {"user", "tourPackage"})
    List<Review> findByTourPackageAgencyIdAndTourPackageActiveTrueOrderByCreatedAtDesc(Long agencyId, Pageable page);

    boolean existsByUserIdAndTourPackageId(Long userId, Long packageId);
}

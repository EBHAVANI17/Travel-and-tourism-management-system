package com.travvy.service;

import com.travvy.domain.BookingStatus;
import com.travvy.domain.Review;
import com.travvy.domain.TourPackage;
import com.travvy.domain.User;
import com.travvy.repo.*;
import com.travvy.security.AuthUser;
import com.travvy.web.ApiException;
import com.travvy.web.Dto.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Public catalogue: search, package pages, reviews, landing-page data. */
@Service
public class CatalogService {
    private final PackageRepository packages;
    private final ReviewRepository reviews;
    private final BookingRepository bookings;
    private final UserRepository users;

    public CatalogService(PackageRepository packages, ReviewRepository reviews, BookingRepository bookings, UserRepository users) {
        this.packages = packages;
        this.reviews = reviews;
        this.bookings = bookings;
        this.users = users;
    }

    public record Search(String q, String from, String category, BigDecimal maxPrice, Integer maxDays, LocalDate date, Integer people, String sort) {}

    @Transactional(readOnly = true)
    public List<PackageCard> search(Search s) {
        Specification<TourPackage> spec = (root, query, cb) -> cb.isTrue(root.get("active"));
        if (s.q() != null && !s.q().isBlank()) {
            String like = "%" + s.q().trim().toLowerCase().replace("%", "").replace("_", "") + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("location")), like),
                    cb.like(cb.lower(root.get("summary")), like)));
        }
        if (s.from() != null && !s.from().isBlank()) { // a trip without a starting place starts where it goes
            String like = "%" + s.from().trim().toLowerCase().replace("%", "").replace("_", "") + "%";
            spec = spec.and((root, query, cb) -> cb.like(cb.lower(cb.coalesce(root.get("startFrom"), root.get("location"))), like));
        }
        if (s.category() != null && !s.category().isBlank())
            spec = spec.and((root, query, cb) -> cb.equal(root.get("category"), s.category()));
        if (s.maxPrice() != null)
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("price"), s.maxPrice()));
        if (s.maxDays() != null)
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("durationDays"), s.maxDays()));
        // trips that run on the travel date, and take a group this size
        if (s.date() != null)
            spec = spec.and((root, query, cb) -> cb.and(
                    cb.lessThanOrEqualTo(root.get("availableFrom"), s.date()),
                    cb.greaterThanOrEqualTo(root.get("availableTo"), s.date())));
        if (s.people() != null)
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("maxGroup"), s.people()));
        Sort sort = switch (s.sort() == null ? "" : s.sort()) {
            case "price_asc" -> Sort.by("price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "rating" -> Sort.by(Sort.Direction.DESC, "ratingAvg", "ratingCount");
            case "duration" -> Sort.by("durationDays");
            default -> Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"));
        };
        return packages.findAll(spec, sort).stream().map(PackageCard::of).toList();
    }

    @Transactional(readOnly = true)
    public List<PackageCard> featured(int limit) {
        return packages.findAll((root, q, cb) -> cb.isTrue(root.get("active")),
                PageRequest.of(0, limit, Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("ratingAvg")))).stream().map(PackageCard::of).toList();
    }

    @Transactional(readOnly = true)
    public List<String> categories() { return packages.activeCategories(); }

    @Transactional(readOnly = true)
    public PackageDetail detail(long id, AuthUser viewer) {
        TourPackage p = packages.findById(id).orElseThrow(ApiException::notFound);
        boolean owner = viewer != null && (viewer.isAdmin() || p.getAgency().getId() == viewer.id());
        if (!p.isActive() && !owner) throw ApiException.notFound();
        List<ReviewView> list = reviews.findByTourPackageIdOrderByCreatedAtDesc(id).stream().map(ReviewView::of).toList();
        Boolean canReview = viewer == null ? null :
                bookings.existsByUserIdAndTourPackageIdAndStatusNot(viewer.id(), id, BookingStatus.CANCELLED)
                        && !reviews.existsByUserIdAndTourPackageId(viewer.id(), id);
        return PackageDetail.of(p, list, canReview);
    }

    @Transactional
    public ReviewView addReview(long packageId, AuthUser u, ReviewRequest r) {
        TourPackage p = packages.findById(packageId).orElseThrow(ApiException::notFound);
        if (!bookings.existsByUserIdAndTourPackageIdAndStatusNot(u.id(), packageId, BookingStatus.CANCELLED))
            throw new ApiException(HttpStatus.FORBIDDEN, "Only travellers who booked this trip can review it.");
        if (reviews.existsByUserIdAndTourPackageId(u.id(), packageId))
            throw new ApiException(HttpStatus.CONFLICT, "You have already reviewed this trip.");
        User user = users.getReferenceById(u.id());
        Review saved = reviews.save(new Review(user, p, r.rating(), r.comment().trim()));
        p.addRating(r.rating());
        return new ReviewView(saved.getId(), u.name(), p.getId(), p.getName(), saved.getRating(), saved.getComment(), saved.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<ReviewView> testimonials(int limit) {
        return new ArrayList<>(reviews.findByRatingGreaterThanEqualOrderByCreatedAtDesc(4, PageRequest.of(0, limit))
                .stream().map(ReviewView::of).toList());
    }

    @Transactional(readOnly = true)
    public Stats stats() {
        return new Stats(packages.countByActiveTrue(), packages.activeDestinations(), bookings.totalTravellers(), reviews.count());
    }
}

package com.travvy.web;

import com.travvy.domain.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

/** Request and response shapes of the REST API. */
public final class Dto {
    private Dto() {}

    static List<String> lines(String s) {
        if (s == null || s.isBlank()) return List.of();
        return Arrays.stream(s.split("\\r?\\n")).map(String::trim).filter(l -> !l.isEmpty()).toList();
    }

    // ---------- auth ----------
    public record RegisterRequest(
            @NotBlank(message = "Please enter your full name.") @Size(min = 2, max = 120, message = "Please enter your full name.") String fullName,
            @Pattern(regexp = "^[A-Za-z0-9_.]{3,30}$", message = "Username must be 3-30 letters, numbers, dots or underscores.") String username,
            @NotBlank(message = "Please enter a valid email address.") @Email(message = "Please enter a valid email address.") @Size(max = 160) String email,
            @Pattern(regexp = "^$|^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid phone number.") String phone,
            @NotNull(message = "Password is required.") @Size(min = 8, max = 72, message = "Password needs 8-72 characters.") String password,
            Role accountType,
            @Size(max = 160) String companyName) {}

    public record LoginRequest(@NotBlank(message = "Enter your username or email.") String login,
                               @NotBlank(message = "Enter your password.") String password) {}

    public record UserView(long id, String fullName, String username, String email, String phone, Role role, String companyName) {
        public static UserView of(User u) {
            return new UserView(u.getId(), u.getFullName(), u.getUsername(), u.getEmail(), u.getPhone(), u.getRole(), u.getCompanyName());
        }
    }

    // ---------- packages ----------
    public record PackageCard(long id, String name, String location, String category, String summary, BigDecimal price,
                              int durationDays, String imageUrl, boolean featured, BigDecimal ratingAvg, int ratingCount, String startFrom) {
        public static PackageCard of(TourPackage p) {
            return new PackageCard(p.getId(), p.getName(), p.getLocation(), p.getCategory(), p.getSummary(), p.getPrice(),
                    p.getDurationDays(), p.getImageUrl(), p.isFeatured(), p.getRatingAvg(), p.getRatingCount(), p.getStartFrom());
        }
    }

    public record PackageDetail(long id, String name, String location, String category, String summary, String description,
                                List<String> itinerary, List<String> inclusions, List<String> exclusions, List<String> travelTips,
                                String bestSeason, BigDecimal price, int durationDays, int maxGroup,
                                LocalDate availableFrom, LocalDate availableTo, String imageUrl, boolean active,
                                Double lat, Double lng, BigDecimal ratingAvg, int ratingCount, String agencyName, Long agencyId, String startFrom,
                                List<ReviewView> reviews, Boolean canReview) {
        public static PackageDetail of(TourPackage p, List<ReviewView> reviews, Boolean canReview) {
            return new PackageDetail(p.getId(), p.getName(), p.getLocation(), p.getCategory(), p.getSummary(), p.getDescription(),
                    lines(p.getItinerary()), lines(p.getInclusions()), lines(p.getExclusions()), lines(p.getTravelTips()),
                    p.getBestSeason(), p.getPrice(), p.getDurationDays(), p.getMaxGroup(), p.getAvailableFrom(), p.getAvailableTo(),
                    p.getImageUrl(), p.isActive(), p.getLat(), p.getLng(), p.getRatingAvg(), p.getRatingCount(), p.getAgency().displayName(),
                    p.getAgency().getRole() == Role.AGENCY ? p.getAgency().getId() : null, p.getStartFrom(), reviews, canReview);
        }
    }

    /** Raw editable fields, used by the partner editor. */
    public record PackageForm(
            @NotBlank(message = "Package name is required.") @Size(min = 3, max = 120, message = "Package name needs 3-120 characters.") String name,
            @NotBlank(message = "Location is required.") @Size(max = 120) String location,
            @Size(max = 120) String startFrom,
            @NotBlank(message = "Please choose a category.") String category,
            @NotBlank(message = "Write a one-line summary.") @Size(min = 10, max = 255, message = "Summary needs 10-255 characters.") String summary,
            @NotBlank(message = "Description is required.") @Size(min = 30, max = 5000, message = "Description needs 30-5000 characters.") String description,
            @Size(max = 5000) String itinerary,
            @Size(max = 3000) String inclusions,
            @Size(max = 3000) String exclusions,
            @Size(max = 3000) String travelTips,
            @Size(max = 80) String bestSeason,
            @NotNull(message = "Price is required.") @DecimalMin(value = "1", message = "Price must be positive.") @Digits(integer = 8, fraction = 2) BigDecimal price,
            @Min(value = 1, message = "Duration must be 1-60 days.") @Max(value = 60, message = "Duration must be 1-60 days.") int durationDays,
            @Min(value = 1, message = "Group size must be 1-200.") @Max(value = 200, message = "Group size must be 1-200.") int maxGroup,
            @NotNull(message = "Choose an availability start date.") LocalDate availableFrom,
            @NotNull(message = "Choose an availability end date.") LocalDate availableTo,
            @NotBlank(message = "Image is required.") @Size(max = 500) String imageUrl,
            boolean featured) {
        public static PackageForm of(TourPackage p) {
            return new PackageForm(p.getName(), p.getLocation(), p.getStartFrom(), p.getCategory(), p.getSummary(), p.getDescription(), p.getItinerary(),
                    p.getInclusions(), p.getExclusions(), p.getTravelTips(), p.getBestSeason(), p.getPrice(), p.getDurationDays(),
                    p.getMaxGroup(), p.getAvailableFrom(), p.getAvailableTo(), p.getImageUrl(), p.isFeatured());
        }
    }

    public record PartnerPackage(long id, String name, String location, String category, BigDecimal price, int durationDays,
                                 boolean active, boolean featured, BigDecimal ratingAvg, int ratingCount) {
        public static PartnerPackage of(TourPackage p) {
            return new PartnerPackage(p.getId(), p.getName(), p.getLocation(), p.getCategory(), p.getPrice(), p.getDurationDays(),
                    p.isActive(), p.isFeatured(), p.getRatingAvg(), p.getRatingCount());
        }
    }

    // ---------- bookings ----------
    public record BookingRequest(@NotNull long packageId,
                                 @NotNull(message = "Please choose a travel date.") LocalDate travelDate,
                                 @Min(value = 1, message = "At least 1 traveller.") int travelers,
                                 @NotBlank(message = "Please enter a contact phone.") @Pattern(regexp = "^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid contact phone number.") String phone,
                                 @Size(max = 500, message = "Special requests can be up to 500 characters.") String specialRequests) {}

    public record BookingView(long id, String reference, long packageId, String packageName, String location, String imageUrl,
                              int durationDays, LocalDate travelDate, LocalDate returnDate, int travelers, BigDecimal totalAmount,
                              String contactPhone, String specialRequests, BookingStatus status, boolean cancellable,
                              Instant createdAt, String customerName, String customerEmail, String payment) {
        public static BookingView of(Booking b, boolean includeCustomer) { return of(b, includeCustomer, null); }

        public static BookingView of(Booking b, boolean includeCustomer, String payment) {
            TourPackage p = b.getTourPackage();
            return new BookingView(b.getId(), b.reference(), p.getId(), p.getName(), p.getLocation(), p.getImageUrl(),
                    p.getDurationDays(), b.getTravelDate(), b.getTravelDate().plusDays(Math.max(p.getDurationDays() - 1, 0)),
                    b.getTravelers(), b.getTotalAmount(), b.getContactPhone(), b.getSpecialRequests(), b.getStatus(),
                    b.isCancellable(LocalDate.now()), b.getCreatedAt(),
                    includeCustomer ? b.getUser().getFullName() : null, includeCustomer ? b.getUser().getEmail() : null, payment);
        }
    }

    public record StatusRequest(@NotNull BookingStatus status) {}

    // ---------- reviews ----------
    public record ReviewRequest(@Min(value = 1, message = "Pick 1 to 5 stars.") @Max(value = 5, message = "Pick 1 to 5 stars.") int rating,
                                @NotBlank(message = "Write a few words about your trip.") @Size(min = 10, max = 1000, message = "Reviews need 10-1000 characters.") String comment) {}

    public record ReviewView(long id, String authorName, long packageId, String packageName, int rating, String comment, Instant createdAt) {
        public static ReviewView of(Review r) {
            return new ReviewView(r.getId(), r.getUser().getFullName(), r.getTourPackage().getId(), r.getTourPackage().getName(),
                    r.getRating(), r.getComment(), r.getCreatedAt());
        }
    }

    // ---------- misc ----------
    public record Stats(long packages, long destinations, long travellers, long reviews) {}

    public record InquiryRequest(@NotBlank(message = "Please enter your name.") @Size(max = 120) String name,
                                 @NotBlank(message = "Please enter a valid email.") @Email(message = "Please enter a valid email.") @Size(max = 160) String email,
                                 @NotBlank(message = "Please write a message.") @Size(min = 10, max = 2000, message = "Message needs 10-2000 characters.") String message) {}

    public record Dashboard(BigDecimal revenue, long pending, long travellers, List<PartnerPackage> packages, List<BookingView> bookings) {}
}

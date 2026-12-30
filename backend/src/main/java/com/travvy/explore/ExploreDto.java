package com.travvy.explore;

import com.travvy.domain.FareRule;
import com.travvy.domain.Place;
import com.travvy.domain.PlaceCategory;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

/** Request and response shapes for Explore nearby. */
public final class ExploreDto {
    private ExploreDto() {}

    public record PlaceCard(long id, String city, String name, PlaceCategory category, String summary,
                            double lat, double lng, String address, String openHours, String entryFee, String source,
                            String website, String phone) {
        static PlaceCard of(Place p) {
            return new PlaceCard(p.getId(), p.getCity(), p.getName(), p.getCategory(), p.getSummary(),
                    p.getLat(), p.getLng(), p.getAddress(), p.getOpenHours(), p.getEntryFee(), p.getSource(),
                    p.getWebsite(), p.getPhone());
        }
    }

    /** A place as seen from the traveller's position. */
    public record NearbyPlace(PlaceCard place, double distanceKm, double roadKm, TravelAdvisor.Option best, String currency) {}

    public record NearbyResult(double lat, double lng, double radiusKm, int people, String near, LivePlaces.State live, List<NearbyPlace> results) {}

    /** A starting point: a city or one of our landmarks. */
    public record Spot(String name, String area, String countryCode, String kind, double lat, double lng) {}

    public record PlaceDetail(PlaceCard place, String description, String tips, Integer visitMins,
                              TravelAdvisor.Plan travel, List<NearbyPlace> around) {}

    public record StartPoint(long id, String city, String name, PlaceCategory category, double lat, double lng) {}

    public record Meta(List<String> cities, List<PlaceCategory> categories, List<StartPoint> startPoints) {}

    // ---------- admin ----------
    public record PlaceForm(
            @NotBlank(message = "City is required.") @Size(max = 80) String city,
            @NotBlank(message = "Name is required.") @Size(max = 160) String name,
            @NotNull(message = "Choose a category.") PlaceCategory category,
            @NotBlank(message = "Add a one-line summary.") @Size(max = 255) String summary,
            @Size(max = 4000) String description,
            @NotNull(message = "Latitude is required.") @DecimalMin(value = "-90", message = "Latitude must be between -90 and 90.") @DecimalMax(value = "90", message = "Latitude must be between -90 and 90.") Double lat,
            @NotNull(message = "Longitude is required.") @DecimalMin(value = "-180", message = "Longitude must be between -180 and 180.") @DecimalMax(value = "180", message = "Longitude must be between -180 and 180.") Double lng,
            @Size(max = 255) String address,
            @Size(max = 160) String openHours,
            @Size(max = 120) String entryFee,
            @Size(max = 2000) String tips,
            @Min(value = 5, message = "Visit time must be 5-1440 minutes.") @Max(value = 1440, message = "Visit time must be 5-1440 minutes.") Integer visitMins,
            boolean startPoint,
            Boolean active) {
        static PlaceForm of(Place p) {
            return new PlaceForm(p.getCity(), p.getName(), p.getCategory(), p.getSummary(), p.getDescription(), p.getLat(), p.getLng(),
                    p.getAddress(), p.getOpenHours(), p.getEntryFee(), p.getTips(), p.getVisitMins(), p.isStartPoint(), p.isActive());
        }
    }

    public record AdminPlace(long id, String city, String name, PlaceCategory category, double lat, double lng, boolean startPoint, boolean active) {
        static AdminPlace of(Place p) {
            return new AdminPlace(p.getId(), p.getCity(), p.getName(), p.getCategory(), p.getLat(), p.getLng(), p.isStartPoint(), p.isActive());
        }
    }

    public record FareView(long id, String city, String mode, String label, BigDecimal baseFare, BigDecimal baseKm, BigDecimal perKm,
                           BigDecimal maxFare, BigDecimal avgKmh, BigDecimal minKm, BigDecimal maxKm, int seats, boolean perDay,
                           String notes, boolean active, String updatedAt) {
        static FareView of(FareRule f) {
            return new FareView(f.getId(), f.getCity(), f.getMode().name(), f.getLabel(), f.getBaseFare(), f.getBaseKm(), f.getPerKm(),
                    f.getMaxFare(), f.getAvgKmh(), f.getMinKm(), f.getMaxKm(), f.getSeats(), f.isPerDay(), f.getNotes(), f.isActive(),
                    f.getUpdatedAt() == null ? null : f.getUpdatedAt().toString());
        }
    }

    public record FareForm(
            @NotBlank(message = "Label is required.") @Size(max = 80) String label,
            @NotNull @DecimalMin(value = "0", message = "Fares can't be negative.") @Digits(integer = 6, fraction = 2) BigDecimal baseFare,
            @NotNull @DecimalMin(value = "0", message = "Distances can't be negative.") @Digits(integer = 4, fraction = 2) BigDecimal baseKm,
            @NotNull @DecimalMin(value = "0", message = "Fares can't be negative.") @Digits(integer = 6, fraction = 2) BigDecimal perKm,
            @DecimalMin(value = "0", message = "Fares can't be negative.") @Digits(integer = 6, fraction = 2) BigDecimal maxFare,
            @NotNull @DecimalMin(value = "0.5", message = "Average speed must be at least 0.5 km/h.") @DecimalMax(value = "120", message = "Average speed must be at most 120 km/h.") BigDecimal avgKmh,
            @NotNull @DecimalMin(value = "0", message = "Distances can't be negative.") @Digits(integer = 4, fraction = 2) BigDecimal minKm,
            @DecimalMin(value = "0.1", message = "Maximum distance must be above 0.") @Digits(integer = 4, fraction = 2) BigDecimal maxKm,
            @Min(value = 1, message = "Seats must be 1-99.") @Max(value = 99, message = "Seats must be 1-99.") int seats,
            @Size(max = 255) String notes,
            boolean active) {}
}

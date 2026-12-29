package com.travvy.rental;

import com.travvy.domain.*;
import com.travvy.rental.RentalPricing.Quote;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class RentalDto {
    private RentalDto() {}

    // ---------- public ----------
    public record VehicleCard(long id, VehicleType type, String typeLabel, String model, int seats, BigDecimal pricePerHour,
                              BigDecimal pricePerDay, BigDecimal deposit, int minHours, boolean licenceRequired, String includes,
                              int units, String imageUrl, Integer available, Quote quote, String quoteError) {}

    public record ShopCard(long id, String name, String city, String address, double lat, double lng, Double distanceKm,
                           boolean verified, String openHours, String phone, String description, BigDecimal fromPerDay,
                           List<VehicleCard> vehicles, String timeZone) {}

    public record NearbyShops(double lat, double lng, double radiusKm, String start, String end, List<ShopCard> shops) {}

    public record QuoteView(long vehicleId, Quote quote, int available) {}

    // ---------- traveller bookings ----------
    public record BookRequest(
            @NotNull(message = "Choose a vehicle.") Long vehicleId,
            @NotBlank(message = "Choose a pick-up time.") @Size(max = 40) String startAt,
            @NotBlank(message = "Choose a return time.") @Size(max = 40) String endAt,
            @Min(value = 1, message = "Choose at least one vehicle.") @Max(value = 20, message = "You can book up to 20 vehicles at once.") int units,
            @NotBlank(message = "Please enter a phone number the shop can reach you on.")
            @Pattern(regexp = "^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid phone number.") String phone,
            @Size(max = 500, message = "Notes can be up to 500 characters.") String notes,
            boolean licenceConfirmed) {}

    public record RentalBookingView(long id, String reference, long vehicleId, VehicleType type, String typeLabel, String model,
                                    long shopId, String shopName, String shopAddress, String shopPhone, double shopLat, double shopLng, String timeZone,
                                    Instant startAt, Instant endAt, int units, BigDecimal totalAmount, BigDecimal deposit,
                                    String contactPhone, String notes, BookingStatus status, boolean cancellable, Instant createdAt,
                                    String customerName, String customerEmail, String payment, String imageUrl) {
        public static RentalBookingView of(VehicleBooking b, boolean includeCustomer) { return of(b, includeCustomer, null); }

        public static RentalBookingView of(VehicleBooking b, boolean includeCustomer, String payment) {
            Vehicle v = b.getVehicle();
            RentalShop s = v.getShop();
            return new RentalBookingView(b.getId(), b.reference(), v.getId(), v.getType(), v.getType().label(), v.getModel(),
                    s.getId(), s.getName(), s.getAddress(), s.getPhone(), s.getLat(), s.getLng(), s.zone().getId(), b.getStartAt(), b.getEndAt(),
                    b.getUnits(), b.getTotalAmount(), b.getDeposit(), b.getContactPhone(), b.getNotes(), b.getStatus(),
                    b.isCancellable(Instant.now()), b.getCreatedAt(),
                    includeCustomer ? b.getUser().getFullName() : null, includeCustomer ? b.getUser().getEmail() : null, payment, v.getImageUrl());
        }
    }

    // ---------- rental partners ----------
    public record ShopForm(
            @NotBlank(message = "Please enter the shop name.") @Size(max = 160) String name,
            @NotBlank(message = "Please enter the city.") @Size(max = 80) String city,
            @NotNull(message = "Latitude is required.") @DecimalMin(value = "-90", message = "Latitude must be between -90 and 90.")
            @DecimalMax(value = "90", message = "Latitude must be between -90 and 90.") Double lat,
            @NotNull(message = "Longitude is required.") @DecimalMin(value = "-180", message = "Longitude must be between -180 and 180.")
            @DecimalMax(value = "180", message = "Longitude must be between -180 and 180.") Double lng,
            @NotBlank(message = "Please enter the address.") @Size(max = 255) String address,
            @NotBlank(message = "Please enter the shop phone number.")
            @Pattern(regexp = "^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid phone number.") String phone,
            @Size(max = 160) String openHours,
            @Size(max = 1000) String description) {}

    public record VehicleForm(
            @NotNull(message = "Choose the vehicle type.") VehicleType type,
            @NotBlank(message = "Please enter the model.") @Size(max = 120) String model,
            @Min(value = 1, message = "Seats must be 1-20.") @Max(value = 20, message = "Seats must be 1-20.") int seats,
            @DecimalMin(value = "1", message = "Hourly price must be at least ₹1.") BigDecimal pricePerHour,
            @NotNull(message = "Please enter the day price.") @DecimalMin(value = "1", message = "Day price must be at least ₹1.") BigDecimal pricePerDay,
            @NotNull @DecimalMin(value = "0", message = "Deposit can't be negative.") BigDecimal deposit,
            @Min(value = 1, message = "Minimum rental must be 1-72 hours.") @Max(value = 72, message = "Minimum rental must be 1-72 hours.") int minHours,
            boolean licenceRequired,
            @Size(max = 255) String includes,
            @Min(value = 1, message = "Units must be 1-500.") @Max(value = 500, message = "Units must be 1-500.") int units,
            @Size(max = 500) @Pattern(regexp = "^$|^https://.+", message = "Image link must start with https://") String imageUrl) {}

    public record PartnerShop(long id, String name, String city, String address, double lat, double lng, String phone,
                              String openHours, String description, boolean verified, boolean active, List<PartnerVehicle> vehicles) {}

    public record PartnerVehicle(long id, long shopId, VehicleType type, String typeLabel, String model, int seats,
                                 BigDecimal pricePerHour, BigDecimal pricePerDay, BigDecimal deposit, int minHours,
                                 boolean licenceRequired, String includes, int units, String imageUrl, boolean active) {
        public static PartnerVehicle of(Vehicle v) {
            return new PartnerVehicle(v.getId(), v.getShop().getId(), v.getType(), v.getType().label(), v.getModel(), v.getSeats(),
                    v.getPricePerHour(), v.getPricePerDay(), v.getDeposit(), v.getMinHours(), v.isLicenceRequired(), v.getIncludes(),
                    v.getUnits(), v.getImageUrl(), v.isActive());
        }
    }

    public record Stats(long shops, long vehicles, long pending, long upcoming, BigDecimal earned) {}

    public record Dashboard(Stats stats, List<PartnerShop> shops, List<RentalBookingView> bookings) {}

    public record StatusRequest(@NotNull(message = "Choose a status.") BookingStatus status) {}

    // ---------- admin ----------
    public record AdminShop(long id, String name, String city, String address, String phone, String ownerName, String ownerEmail,
                            boolean verified, boolean active, Instant createdAt) {}
}

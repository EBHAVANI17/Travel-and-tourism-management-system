package com.travvy.stay;

import com.travvy.domain.*;
import com.travvy.stay.StayPricing.Quote;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;

public final class StayDto {
    private StayDto() {}

    static List<String> amenities(String s) {
        return s == null || s.isBlank() ? List.of() : Arrays.stream(s.split(",")).map(String::trim).filter(x -> !x.isEmpty()).toList();
    }

    // ---------- public ----------
    public record RoomCard(long id, String name, String beds, int capacity, BigDecimal pricePerNight, BigDecimal weekendPrice,
                           boolean breakfastIncluded, int totalRooms, Integer available, int roomsNeeded, Quote quote, String quoteError) {}

    public record HotelCard(long id, HotelKind kind, String kindLabel, String name, String city, Integer stars, String address,
                            double lat, double lng, Double distanceKm, boolean verified, String phone, LocalTime checkIn,
                            LocalTime checkOut, List<String> amenities, String houseRules, String description, String imageUrl,
                            BigDecimal fromPerNight, List<RoomCard> rooms, String timeZone) {}

    public record NearbyStays(double lat, double lng, double radiusKm, LocalDate checkIn, LocalDate checkOut, int guests,
                              List<HotelCard> hotels) {}

    public record QuoteView(long roomId, Quote quote, int available) {}

    // ---------- traveller bookings ----------
    public record BookRequest(
            @NotNull(message = "Choose a room.") Long roomId,
            @NotNull(message = "Choose a check-in date.") LocalDate checkIn,
            @NotNull(message = "Choose a check-out date.") LocalDate checkOut,
            @Min(value = 1, message = "Choose at least one room.") @Max(value = 20, message = "You can book up to 20 rooms at once.") int rooms,
            @Min(value = 1, message = "Add at least one guest.") @Max(value = 60, message = "Up to 60 guests per booking.") int guests,
            @NotBlank(message = "Please enter a phone number the property can reach you on.")
            @Pattern(regexp = "^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid phone number.") String phone,
            @Size(max = 500, message = "Notes can be up to 500 characters.") String notes) {}

    public record StayBookingView(long id, String reference, long roomId, String roomName, long hotelId, String hotelName,
                                  HotelKind kind, String hotelAddress, String hotelPhone, double hotelLat, double hotelLng,
                                  LocalTime hotelCheckIn, LocalTime hotelCheckOut, LocalDate checkIn, LocalDate checkOut, long nights,
                                  int rooms, int guests, boolean breakfastIncluded, BigDecimal totalAmount, String contactPhone,
                                  String notes, BookingStatus status, boolean cancellable, Instant createdAt,
                                  String customerName, String customerEmail, String payment, String imageUrl) {
        public static StayBookingView of(StayBooking b, boolean includeCustomer) { return of(b, includeCustomer, null); }

        public static StayBookingView of(StayBooking b, boolean includeCustomer, String payment) {
            Room r = b.getRoom();
            Hotel h = r.getHotel();
            return new StayBookingView(b.getId(), b.reference(), r.getId(), r.getName(), h.getId(), h.getName(), h.getKind(),
                    h.getAddress(), h.getPhone(), h.getLat(), h.getLng(), h.getCheckIn(), h.getCheckOut(), b.getCheckIn(), b.getCheckOut(),
                    b.getCheckOut().toEpochDay() - b.getCheckIn().toEpochDay(), b.getRooms(), b.getGuests(), r.isBreakfastIncluded(),
                    b.getTotalAmount(), b.getContactPhone(), b.getNotes(), b.getStatus(), b.isCancellable(LocalDate.now(h.zone())), b.getCreatedAt(),
                    includeCustomer ? b.getUser().getFullName() : null, includeCustomer ? b.getUser().getEmail() : null, payment, h.getImageUrl());
        }
    }

    // ---------- hotel partners ----------
    public record HotelForm(
            @NotNull(message = "Choose the type of property.") HotelKind kind,
            @NotBlank(message = "Please enter the property name.") @Size(max = 160) String name,
            @NotBlank(message = "Please enter the city.") @Size(max = 80) String city,
            @Min(value = 1, message = "Stars must be 1-5.") @Max(value = 5, message = "Stars must be 1-5.") Integer stars,
            @NotNull(message = "Latitude is required.") @DecimalMin(value = "-90", message = "Latitude must be between -90 and 90.")
            @DecimalMax(value = "90", message = "Latitude must be between -90 and 90.") Double lat,
            @NotNull(message = "Longitude is required.") @DecimalMin(value = "-180", message = "Longitude must be between -180 and 180.")
            @DecimalMax(value = "180", message = "Longitude must be between -180 and 180.") Double lng,
            @NotBlank(message = "Please enter the address.") @Size(max = 255) String address,
            @NotBlank(message = "Please enter the front desk phone number.")
            @Pattern(regexp = "^\\+?[0-9 \\-]{7,20}$", message = "Please enter a valid phone number.") String phone,
            @NotNull(message = "Please enter the check-in time.") LocalTime checkIn,
            @NotNull(message = "Please enter the check-out time.") LocalTime checkOut,
            @Size(max = 500) String amenities,
            @Size(max = 1000) String houseRules,
            @Size(max = 2000) String description,
            @Size(max = 500) @Pattern(regexp = "^$|^https://.+", message = "Image link must start with https://") String imageUrl) {}

    public record RoomForm(
            @NotBlank(message = "Please enter the room name.") @Size(max = 120) String name,
            @Size(max = 120) String beds,
            @Min(value = 1, message = "Guests per room must be 1-20.") @Max(value = 20, message = "Guests per room must be 1-20.") int capacity,
            @NotNull(message = "Please enter the nightly price.") @DecimalMin(value = "1", message = "Nightly price must be at least ₹1.") BigDecimal pricePerNight,
            @DecimalMin(value = "1", message = "Weekend price must be at least ₹1.") BigDecimal weekendPrice,
            boolean breakfastIncluded,
            @Min(value = 1, message = "Rooms must be 1-1000.") @Max(value = 1000, message = "Rooms must be 1-1000.") int totalRooms) {}

    public record PartnerRoom(long id, long hotelId, String name, String beds, int capacity, BigDecimal pricePerNight,
                              BigDecimal weekendPrice, boolean breakfastIncluded, int totalRooms, boolean active) {
        public static PartnerRoom of(Room r) {
            return new PartnerRoom(r.getId(), r.getHotel().getId(), r.getName(), r.getBeds(), r.getCapacity(), r.getPricePerNight(),
                    r.getWeekendPrice(), r.isBreakfastIncluded(), r.getTotalRooms(), r.isActive());
        }
    }

    public record PartnerHotel(long id, HotelKind kind, String kindLabel, String name, String city, Integer stars, double lat, double lng,
                               String address, String phone, LocalTime checkIn, LocalTime checkOut, String amenities, String houseRules,
                               String description, String imageUrl, boolean verified, boolean active, List<PartnerRoom> rooms) {}

    public record Stats(long properties, long rooms, long pending, long arrivingSoon, BigDecimal earned) {}

    public record Dashboard(Stats stats, List<PartnerHotel> hotels, List<StayBookingView> bookings) {}

    public record StatusRequest(@NotNull(message = "Choose a status.") BookingStatus status) {}

    // ---------- admin ----------
    public record AdminHotel(long id, HotelKind kind, String name, String city, String address, String phone, String ownerName,
                             String ownerEmail, boolean verified, boolean active, Instant createdAt) {}
}

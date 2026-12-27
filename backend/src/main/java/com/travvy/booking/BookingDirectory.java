package com.travvy.booking;

import com.travvy.repo.BookingRepository;
import com.travvy.repo.StayBookingRepository;
import com.travvy.repo.VehicleBookingRepository;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Looks up any booking by kind and id. Callers check who may see it. */
@Component
public class BookingDirectory {
    private final BookingRepository packages;
    private final VehicleBookingRepository rentals;
    private final StayBookingRepository stays;

    public BookingDirectory(BookingRepository packages, VehicleBookingRepository rentals, StayBookingRepository stays) {
        this.packages = packages;
        this.rentals = rentals;
        this.stays = stays;
    }

    public Optional<BookingSummary> find(BookingKind kind, long id) {
        return switch (kind) {
            case PACKAGE -> packages.findById(id).map(BookingSummary::of);
            case RENTAL -> rentals.findWithDetails(id).map(BookingSummary::of);
            case STAY -> stays.findWithDetails(id).map(BookingSummary::of);
        };
    }
}

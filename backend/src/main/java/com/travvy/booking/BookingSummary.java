package com.travvy.booking;

import com.travvy.domain.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Any booking (package, rental or stay) described the same way, for payments and messages.
 * {@code payable} is true while the booking is open and hasn't started, i.e. while it can still be paid or cancelled.
 */
public record BookingSummary(BookingKind kind, long id, String reference, long travellerId, String travellerName,
                             String travellerEmail, String travellerPhone, String item, String partnerName,
                             String partnerEmail, String partnerPhone, String when, BigDecimal amount,
                             String payAtPartner, BookingStatus status, boolean payable) {

    static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Locale EN_IN = Locale.forLanguageTag("en-IN");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEE d MMM yyyy", EN_IN);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("EEE d MMM, h:mm a", EN_IN);

    public String title() { return kind == BookingKind.STAY ? "stay" : kind == BookingKind.RENTAL ? "rental" : "trip"; }

    public static BookingSummary of(Booking b) {
        TourPackage p = b.getTourPackage();
        User agency = p.getAgency();
        LocalDate today = LocalDate.now(INDIA);
        return new BookingSummary(BookingKind.PACKAGE, b.getId(), b.reference(), b.getUser().getId(), b.getUser().getFullName(),
                b.getUser().getEmail(), b.getContactPhone(), p.getName() + " (" + b.getTravelers() + (b.getTravelers() == 1 ? " traveller)" : " travellers)"),
                agency.getCompanyName() != null ? agency.getCompanyName() : agency.getFullName(), agency.getEmail(), agency.getPhone(),
                DAY.format(b.getTravelDate()), b.getTotalAmount(), null, b.getStatus(), b.isCancellable(today));
    }

    public static BookingSummary of(VehicleBooking b) {
        Vehicle v = b.getVehicle();
        RentalShop s = v.getShop();
        return new BookingSummary(BookingKind.RENTAL, b.getId(), b.reference(), b.getUser().getId(), b.getUser().getFullName(),
                b.getUser().getEmail(), b.getContactPhone(), v.getModel() + (b.getUnits() > 1 ? " × " + b.getUnits() : ""), s.getName(),
                s.getOwner().getEmail(), s.getPhone(), TIME.format(b.getStartAt().atZone(s.zone())) + " to " + TIME.format(b.getEndAt().atZone(s.zone())) + " (local time)",
                b.getTotalAmount(), b.getDeposit().signum() > 0 ? "a refundable deposit of ₹" + plain(b.getDeposit()) : null,
                b.getStatus(), b.isCancellable(Instant.now()));
    }

    public static BookingSummary of(StayBooking b) {
        Room r = b.getRoom();
        Hotel h = r.getHotel();
        return new BookingSummary(BookingKind.STAY, b.getId(), b.reference(), b.getUser().getId(), b.getUser().getFullName(),
                b.getUser().getEmail(), b.getContactPhone(), r.getName() + (b.getRooms() > 1 ? " × " + b.getRooms() : "") + ", "
                + b.getGuests() + (b.getGuests() == 1 ? " guest" : " guests"), h.getName(), h.getOwner().getEmail(), h.getPhone(),
                DAY.format(b.getCheckIn()) + " to " + DAY.format(b.getCheckOut()), b.getTotalAmount(), null, b.getStatus(),
                b.isCancellable(LocalDate.now(h.zone())));
    }

    public static String plain(BigDecimal v) {
        java.text.NumberFormat f = java.text.NumberFormat.getNumberInstance(EN_IN);
        f.setMaximumFractionDigits(2);
        return f.format(v);
    }
}

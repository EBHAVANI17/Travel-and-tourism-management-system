package com.travvy.stay;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

/**
 * How a stay is priced and how many rooms are free. Prices are per room per night with taxes included;
 * Friday and Saturday nights may cost more (the weekend price).
 */
public final class StayPricing {
    private StayPricing() {}

    public record Quote(long nights, long weekendNights, BigDecimal perRoom, int rooms, BigDecimal total, String breakdown) {}

    /** A booking's dates and how many rooms it holds. */
    public record Held(LocalDate checkIn, LocalDate checkOut, int rooms) {}

    public static boolean isWeekendNight(LocalDate night) {
        DayOfWeek d = night.getDayOfWeek();
        return d == DayOfWeek.FRIDAY || d == DayOfWeek.SATURDAY;
    }

    public static Quote quote(BigDecimal perNight, BigDecimal weekendPrice, LocalDate checkIn, LocalDate checkOut, int rooms) {
        if (rooms < 1) throw new IllegalArgumentException("Choose at least one room.");
        if (!checkOut.isAfter(checkIn)) throw new IllegalArgumentException("Check-out must be after check-in.");
        BigDecimal weekend = weekendPrice == null ? perNight : weekendPrice;
        long nights = 0, weekendNights = 0;
        for (LocalDate n = checkIn; n.isBefore(checkOut); n = n.plusDays(1)) {
            nights++;
            if (weekendPrice != null && isWeekendNight(n)) weekendNights++;
        }
        long weekdayNights = nights - weekendNights;
        BigDecimal perRoom = perNight.multiply(BigDecimal.valueOf(weekdayNights))
                .add(weekend.multiply(BigDecimal.valueOf(weekendNights))).setScale(2, RoundingMode.HALF_UP);
        StringBuilder b = new StringBuilder();
        if (weekdayNights > 0) b.append(weekdayNights).append(weekdayNights == 1 ? " night × ₹" : " nights × ₹").append(inr(perNight));
        if (weekendNights > 0) b.append(b.isEmpty() ? "" : " + ").append(weekendNights)
                .append(weekendNights == 1 ? " weekend night × ₹" : " weekend nights × ₹").append(inr(weekend));
        if (rooms > 1) b.append(", × ").append(rooms).append(" rooms");
        return new Quote(nights, weekendNights, perRoom, rooms, perRoom.multiply(BigDecimal.valueOf(rooms)), b.toString());
    }

    /** The most rooms held on any single night of [checkIn, checkOut). Bookings that don't share a night don't add up. */
    public static int peakHeld(List<Held> bookings, LocalDate checkIn, LocalDate checkOut) {
        int peak = 0;
        for (LocalDate n = checkIn; n.isBefore(checkOut); n = n.plusDays(1)) {
            final LocalDate night = n;
            int held = bookings.stream().filter(h -> !night.isBefore(h.checkIn()) && night.isBefore(h.checkOut()))
                    .mapToInt(Held::rooms).sum();
            peak = Math.max(peak, held);
        }
        return peak;
    }

    static String inr(BigDecimal v) {
        NumberFormat f = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
        f.setMaximumFractionDigits(2);
        return f.format(v);
    }
}

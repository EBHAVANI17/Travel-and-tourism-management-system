package com.travvy.rental;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.Duration;
import java.util.Locale;

/**
 * How a rental is priced. Time is billed in whole hours (rounded up). Every full 24 hours costs the day
 * rate; leftover hours cost the hourly rate but never more than one more day. Vehicles without an
 * hourly rate are rented by the day only, so leftover hours count as a full day.
 */
public final class RentalPricing {
    private RentalPricing() {}

    public record Quote(long hours, long days, long extraHours, BigDecimal perVehicle, int units,
                        BigDecimal total, BigDecimal deposit, String breakdown) {}

    public static long billableHours(Duration d) {
        if (d.isNegative() || d.isZero()) throw new IllegalArgumentException("The return time must be after the pick-up time.");
        return (d.toMinutes() + 59) / 60;
    }

    public static Quote quote(BigDecimal perHour, BigDecimal perDay, int minHours, BigDecimal deposit, Duration d, int units) {
        if (units < 1) throw new IllegalArgumentException("Choose at least one vehicle.");
        long hours = billableHours(d);
        if (hours < minHours)
            throw new IllegalArgumentException("This vehicle is rented for at least " + minHours + (minHours == 1 ? " hour." : " hours."));
        long days = hours / 24, extra = hours % 24;
        BigDecimal extraCost = BigDecimal.ZERO;
        String extraText = "";
        if (extra > 0) {
            if (perHour == null) {
                days += 1;
                extra = 0;
            } else {
                BigDecimal byHour = perHour.multiply(BigDecimal.valueOf(extra));
                if (byHour.compareTo(perDay) >= 0) {
                    extraCost = perDay;
                    extraText = extra + " h, charged at the day rate";
                } else {
                    extraCost = byHour;
                    extraText = extra + " h × ₹" + plain(perHour);
                }
            }
        }
        BigDecimal perVehicle = perDay.multiply(BigDecimal.valueOf(days)).add(extraCost).setScale(2, RoundingMode.HALF_UP);
        StringBuilder b = new StringBuilder();
        if (days > 0) b.append(days).append(days == 1 ? " day × ₹" : " days × ₹").append(plain(perDay));
        if (!extraText.isEmpty()) b.append(b.isEmpty() ? "" : " + ").append(extraText);
        if (units > 1) b.append(", × ").append(units).append(" vehicles");
        BigDecimal dep = (deposit == null ? BigDecimal.ZERO : deposit).multiply(BigDecimal.valueOf(units));
        return new Quote(hours, days, extra, perVehicle, units, perVehicle.multiply(BigDecimal.valueOf(units)),
                dep.setScale(2, RoundingMode.HALF_UP), b.toString());
    }

    /** Rupees as Indians write them: 1,800 and 1,25,000. */
    private static String plain(BigDecimal v) {
        NumberFormat f = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
        f.setMaximumFractionDigits(2);
        return f.format(v);
    }
}

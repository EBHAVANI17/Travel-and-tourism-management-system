package com.travvy.stay;

import com.travvy.stay.StayPricing.Held;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.*;

class StayPricingTest {
    private static final BigDecimal NIGHT = new BigDecimal("2200"), WEEKEND = new BigDecimal("2600");
    private static final LocalDate MON = LocalDate.of(2026, 3, 2); // a Monday

    @Test
    void weekdayNights() {
        var q = StayPricing.quote(NIGHT, WEEKEND, MON, MON.plusDays(2), 1);
        assertThat(q.nights()).isEqualTo(2);
        assertThat(q.total()).isEqualByComparingTo("4400");
        assertThat(q.breakdown()).isEqualTo("2 nights × ₹2,200");
    }

    @Test
    void fridayAndSaturdayNightsUseTheWeekendPrice() {
        var q = StayPricing.quote(NIGHT, WEEKEND, MON.plusDays(3), MON.plusDays(6), 2); // Thu, Fri, Sat nights
        assertThat(q.weekendNights()).isEqualTo(2);
        assertThat(q.perRoom()).isEqualByComparingTo("7400");
        assertThat(q.total()).isEqualByComparingTo("14800");
        assertThat(q.breakdown()).isEqualTo("1 night × ₹2,200 + 2 weekend nights × ₹2,600, × 2 rooms");
    }

    @Test
    void noWeekendPriceMeansSamePriceEveryNight() {
        var q = StayPricing.quote(NIGHT, null, MON.plusDays(4), MON.plusDays(7), 1);
        assertThat(q.weekendNights()).isZero();
        assertThat(q.total()).isEqualByComparingTo("6600");
    }

    @Test
    void rejectsZeroNights() {
        assertThatThrownBy(() -> StayPricing.quote(NIGHT, null, MON, MON, 1)).hasMessageContaining("after check-in");
    }

    @Test
    void availabilityCountsTheBusiestNightNotEveryBooking() {
        List<Held> held = List.of(new Held(MON, MON.plusDays(1), 8), new Held(MON.plusDays(1), MON.plusDays(2), 8),
                new Held(MON.plusDays(5), MON.plusDays(6), 3));
        assertThat(StayPricing.peakHeld(held, MON, MON.plusDays(2))).isEqualTo(8);
        assertThat(StayPricing.peakHeld(held, MON.plusDays(2), MON.plusDays(5))).isZero(); // check-out day is free again
        assertThat(StayPricing.peakHeld(held, MON, MON.plusDays(7))).isEqualTo(8);
    }
}

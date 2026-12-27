package com.travvy.rental;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Duration;

import static org.assertj.core.api.Assertions.*;

class RentalPricingTest {
    private static final BigDecimal H = new BigDecimal("80"), D = new BigDecimal("450"), DEP = new BigDecimal("1500");

    @Test
    void shortRentalsAreHourly() {
        var q = RentalPricing.quote(H, D, 2, DEP, Duration.ofHours(3), 1);
        assertThat(q.total()).isEqualByComparingTo("240");
        assertThat(q.breakdown()).isEqualTo("3 h × ₹80");
    }

    @Test
    void partHoursRoundUpAndHoursAreCappedAtADay() {
        assertThat(RentalPricing.quote(H, D, 1, DEP, Duration.ofMinutes(61), 1).hours()).isEqualTo(2);
        var q = RentalPricing.quote(H, D, 2, DEP, Duration.ofHours(8), 1);
        assertThat(q.total()).isEqualByComparingTo("450");
        assertThat(q.breakdown()).isEqualTo("8 h, charged at the day rate");
    }

    @Test
    void daysPlusExtraHoursAndUnits() {
        var q = RentalPricing.quote(H, D, 2, DEP, Duration.ofHours(51), 2); // 2 days + 3 h, two scooters
        assertThat(q.days()).isEqualTo(2);
        assertThat(q.perVehicle()).isEqualByComparingTo("1140");
        assertThat(q.total()).isEqualByComparingTo("2280");
        assertThat(q.deposit()).isEqualByComparingTo("3000");
        assertThat(q.breakdown()).isEqualTo("2 days × ₹450 + 3 h × ₹80, × 2 vehicles");
    }

    @Test
    void dailyOnlyVehiclesRoundUpToDays() {
        var q = RentalPricing.quote(null, new BigDecimal("1800"), 24, BigDecimal.ZERO, Duration.ofHours(30), 1);
        assertThat(q.days()).isEqualTo(2);
        assertThat(q.total()).isEqualByComparingTo("3600");
        assertThat(q.breakdown()).isEqualTo("2 days × ₹1,800");
    }

    @Test
    void rejectsTooShortOrBackwards() {
        assertThatThrownBy(() -> RentalPricing.quote(null, D, 24, DEP, Duration.ofHours(8), 1))
                .hasMessageContaining("at least 24 hours");
        assertThatThrownBy(() -> RentalPricing.quote(H, D, 1, DEP, Duration.ofHours(-1), 1))
                .hasMessageContaining("after the pick-up");
    }
}

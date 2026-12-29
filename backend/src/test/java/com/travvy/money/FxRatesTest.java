package com.travvy.money;

import com.travvy.money.FxRates.Rates;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class FxRatesTest {
    private final FxRates fx = new FxRates(null, "");

    @Test
    void readsRupeeRatesAndDropsNonsense() {
        Rates r = fx.parse("{\"amount\":1.0,\"base\":\"INR\",\"date\":\"2026-12-24\",\"rates\":{\"USD\":0.0117,\"JPY\":1.83,\"INR\":1,\"BAD\":0,\"x\":2,\"EUR\":\"?\"}}");
        assertEquals(LocalDate.of(2026, 12, 24), r.asOf());
        assertEquals(Map.of("USD", new BigDecimal("0.0117"), "JPY", new BigDecimal("1.83")), r.rates());
    }

    @Test
    void refusesOtherBasesAndEmptyAnswers() {
        assertThrows(IllegalStateException.class, () -> fx.parse("{\"base\":\"EUR\",\"date\":\"2026-12-24\",\"rates\":{\"USD\":1.1}}"));
        assertThrows(IllegalStateException.class, () -> fx.parse("{\"base\":\"INR\",\"date\":\"2026-12-24\",\"rates\":{}}"));
        assertThrows(IllegalStateException.class, () -> fx.parse("<html>"));
    }

    @Test
    void weekOldRatesStillCountOlderOnesDoNot() {
        LocalDate today = LocalDate.of(2026, 12, 29);
        assertTrue(FxRates.usable(new Rates(today.minusDays(7), Map.of()), today));
        assertFalse(FxRates.usable(new Rates(today.minusDays(8), Map.of()), today));
        assertFalse(FxRates.usable(new Rates(null, Map.of()), today));
    }
}

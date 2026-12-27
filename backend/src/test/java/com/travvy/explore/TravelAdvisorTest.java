package com.travvy.explore;

import com.travvy.domain.FareRule;
import com.travvy.domain.TravelMode;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class TravelAdvisorTest {
    static final List<FareRule> RULES = List.of(
            new FareRule("X", TravelMode.WALK, "Walk", 0, 0, 0, null, 4.5, 0, 2.0, 99, false),
            new FareRule("X", TravelMode.METRO, "Metro", 10, 2, 5, 90.0, 32, 2.5, null, 99, false),
            new FareRule("X", TravelMode.AUTO, "Auto", 36, 2, 18, null, 18, 0.8, 15.0, 3, false),
            new FareRule("X", TravelMode.CAB, "Cab", 80, 2, 22, null, 18, 1.5, null, 4, false),
            new FareRule("X", TravelMode.SCOOTER, "Scooter", 450, 0, 0, null, 22, 5, null, 2, true));

    static TravelAdvisor.NearStation at(String name, double km) {
        return new TravelAdvisor.NearStation(new TravelAdvisor.Station(name, 0, 0), km);
    }

    static TravelAdvisor.Option option(TravelAdvisor.Plan p, TravelMode m) {
        return p.options().stream().filter(o -> o.mode() == m).findFirst().orElse(null);
    }

    @Test
    void shortHopsAreWalks() {
        var p = TravelAdvisor.plan(0.4, 2, RULES, null, null);
        assertEquals(TravelMode.WALK, p.recommended());
        assertEquals(0, option(p, TravelMode.WALK).fareMin());
        assertNull(option(p, TravelMode.AUTO), "0.5 km by road is below the auto minimum");
    }

    @Test
    void autoForSmallGroupsCabForBigOnes() {
        var two = TravelAdvisor.plan(4, 2, RULES, null, null);          // road ≈ 5.6 km
        assertEquals(TravelMode.AUTO, two.recommended());
        var auto = option(two, TravelMode.AUTO);
        assertEquals(1, auto.vehicles());
        assertTrue(auto.fareMin() >= 36 + 3 * 18 && auto.fareMax() > auto.fareMin());
        assertNull(option(two, TravelMode.WALK));
        assertNull(option(two, TravelMode.METRO), "no stations known");
        assertTrue(option(two, TravelMode.SCOOTER).perDay());

        var five = TravelAdvisor.plan(4, 5, RULES, null, null);
        assertEquals(TravelMode.CAB, five.recommended());
        assertEquals(2, option(five, TravelMode.AUTO).vehicles());
        assertEquals(2, option(five, TravelMode.CAB).vehicles());
    }

    @Test
    void metroOnlyWhenBothEndsAreNearStations() {
        // stations at the same lat/lng in this fake: use real-ish coordinates instead
        var a = new TravelAdvisor.NearStation(new TravelAdvisor.Station("A", 12.9757, 77.5728), 0.2);
        var b = new TravelAdvisor.NearStation(new TravelAdvisor.Station("B", 13.0083, 77.5490), 0.3);
        var p = TravelAdvisor.plan(4.5, 2, RULES, a, b);
        var metro = option(p, TravelMode.METRO);
        assertNotNull(metro);
        assertEquals(TravelMode.METRO, p.recommended());
        assertEquals(0, metro.fareMin() % 20, "per-person ticket rounded to ₹10, times 2 people");
        assertEquals("A", metro.fromStation());

        var farFromStation = new TravelAdvisor.NearStation(b.station(), 1.6);
        assertNull(option(TravelAdvisor.plan(4.5, 2, RULES, a, farFromStation), TravelMode.METRO));
        assertNull(option(TravelAdvisor.plan(4.5, 2, RULES, a, a), TravelMode.METRO), "same station");
    }

    @Test
    void longRidesPreferCabsAndMetroFaresAreCapped() {
        var far = new TravelAdvisor.NearStation(new TravelAdvisor.Station("Far", 13.40, 77.80), 0.1);
        var near = new TravelAdvisor.NearStation(new TravelAdvisor.Station("Near", 12.90, 77.50), 0.1);
        var p = TravelAdvisor.plan(40, 1, RULES, near, far);
        assertNull(option(p, TravelMode.AUTO), "autos are capped at 15 km");
        assertEquals(90, option(p, TravelMode.METRO).fareMin(), "metro fare cap");
        assertNotNull(p.recommended());
    }
}

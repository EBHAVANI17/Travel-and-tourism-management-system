package com.travvy.explore;

import com.travvy.domain.FareRule;
import com.travvy.domain.TravelMode;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Suggests ways to get from A to B with an estimated time and fare for each.
 * Pure logic: no database, no network. Rules and fares come from {@link FareRule}s that admins edit.
 */
public final class TravelAdvisor {
    private TravelAdvisor() {}

    /** Metro is only offered when both ends are within this walk of a station. */
    static final double METRO_WALK_KM = 1.0;
    static final double WALK_KMH = 4.5;
    static final double WALK_ALWAYS_KM = 1.2;

    public record Station(String name, double lat, double lng) {}

    /** The nearest metro station to a point and how far it is (straight line). */
    public record NearStation(Station station, double km) {}

    public record Option(TravelMode mode, String label, int minutes, int fareMin, int fareMax, boolean perDay,
                         int vehicles, String fromStation, String toStation, String notes) {}

    public record Plan(double straightKm, double roadKm, List<Option> options, TravelMode recommended, String why, String currency) {}

    /** Further apart than this, it is a journey between cities, not a local ride. */
    static final double LOCAL_KM = 120;

    /** Between cities: drive, train or bus, or fly. Prices change by the day, so only times are estimated. */
    private static Plan journey(double straightKm, double road, int people) {
        List<Option> o = new ArrayList<>();
        if (road <= 900) o.add(new Option(TravelMode.CAR, "Drive", minutes(road, 70, 15), 0, 0, false, (people + 3) / 4, null, null,
                "Plan a break every two hours. Check tolls, and permits if you cross a border."));
        if (road <= 2000) o.add(new Option(TravelMode.TRAIN, "Train or bus", minutes(road, 75, 45), 0, 0, false, 0, null, null,
                "Where there is a land route. Book early for the best price."));
        if (straightKm >= 300) o.add(new Option(TravelMode.FLIGHT, "Fly", minutes(straightKm, 800, 210), 0, 0, false, 0, null, null,
                "Includes about 3 hours for airports. Connecting flights take longer. Check your passport and visa first."));
        TravelMode best = straightKm >= 500 ? TravelMode.FLIGHT : TravelMode.TRAIN;
        return new Plan(Geo.round(straightKm, 0), Geo.round(road, 0), o, best,
                best == TravelMode.FLIGHT ? "By far the quickest over this distance." : "Usually quicker than flying once you count the airport.", null);
    }

    /**
     * @param fromStation nearest metro station to the start, if any
     * @param toStation   nearest metro station to the destination, if any
     */
    public static Plan plan(double straightKm, int people, List<FareRule> rules,
                            NearStation fromStation, NearStation toStation) {
        return plan(straightKm, people, rules, fromStation, toStation, "INR");
    }

    /** @param currency of the fare rules, or null when they carry no prices */
    public static Plan plan(double straightKm, int people, List<FareRule> rules,
                            NearStation fromStation, NearStation toStation, String currency) {
        people = Math.max(1, people);
        double road = Geo.roadKm(straightKm);
        if (straightKm > LOCAL_KM) return journey(straightKm, road, people);
        List<Option> options = new ArrayList<>();
        for (FareRule r : rules) {
            if (!r.isActive()) continue;
            option(r, road, people, fromStation, toStation).ifPresent(options::add);
        }
        options.sort(Comparator.comparingInt(o -> o.mode().ordinal()));

        TravelMode best = null;
        String why = null;
        Optional<Option> walk = find(options, TravelMode.WALK), metro = find(options, TravelMode.METRO),
                auto = find(options, TravelMode.AUTO), cab = find(options, TravelMode.CAB);
        int fastestRoad = options.stream().filter(o -> o.mode() == TravelMode.AUTO || o.mode() == TravelMode.CAB)
                .mapToInt(Option::minutes).min().orElse(Integer.MAX_VALUE);

        if (walk.isPresent() && road <= WALK_ALWAYS_KM) { best = TravelMode.WALK; why = "It's a short walk."; }
        else if (metro.isPresent() && metro.get().minutes() <= fastestRoad + 10) { best = TravelMode.METRO; why = "Skips the traffic and costs the least."; }
        else if (cab.isPresent() && (people > 3 || road > 12)) { best = TravelMode.CAB; why = people > 3 ? "Fits your whole group in one car." : "Most comfortable for a longer ride."; }
        else if (auto.isPresent()) { best = TravelMode.AUTO; why = "Quick and affordable for up to 3 people."; }
        else if (cab.isPresent()) { best = TravelMode.CAB; why = "Door to door."; }
        else if (walk.isPresent()) { best = TravelMode.WALK; why = "It's walkable."; }
        else if (!options.isEmpty()) { best = options.get(0).mode(); why = null; }

        return new Plan(Geo.round(straightKm, 2), Geo.round(road, 2), options, best, why, currency);
    }

    private static Optional<Option> find(List<Option> options, TravelMode mode) {
        return options.stream().filter(o -> o.mode() == mode).findFirst();
    }

    private static Optional<Option> option(FareRule r, double road, int people, NearStation from, NearStation to) {
        double min = d(r.getMinKm()), max = r.getMaxKm() == null ? Double.MAX_VALUE : d(r.getMaxKm());
        if (road < min || road > max) return Optional.empty();
        double kmh = d(r.getAvgKmh());

        switch (r.getMode()) {
            case WALK -> {
                return Optional.of(new Option(r.getMode(), r.getLabel(), minutes(road, kmh, 0), 0, 0, false, 0, null, null, r.getNotes()));
            }
            case METRO -> {
                if (from == null || to == null || from.km() > METRO_WALK_KM || to.km() > METRO_WALK_KM
                        || from.station().name().equals(to.station().name())) return Optional.empty();
                double ride = Geo.roadKm(Geo.km(from.station().lat(), from.station().lng(), to.station().lat(), to.station().lng()));
                if (ride < 1.5) return Optional.empty();
                // per person; metro fares go up in steps, so round up to the next ₹10
                int ticket = r.getPerKm().signum() == 0 ? (int) Math.ceil(capped(r, ride)) : (int) (Math.ceil(capped(r, ride) / 10.0) * 10);
                int mins = minutes(Geo.roadKm(from.km()), WALK_KMH, 0) + minutes(ride, kmh, 5) + minutes(Geo.roadKm(to.km()), WALK_KMH, 0);
                return Optional.of(new Option(r.getMode(), r.getLabel(), mins, ticket * people, ticket * people, false, 0,
                        from.station().name(), to.station().name(), r.getNotes()));
            }
            default -> {
                int vehicles = (int) Math.ceil(people / (double) Math.max(1, r.getSeats()));
                if (r.isPerDay()) {
                    int day = round5(d(r.getBaseFare())) * vehicles;
                    return Optional.of(new Option(r.getMode(), r.getLabel(), minutes(road, kmh, 0), day, day, true, vehicles, null, null, r.getNotes()));
                }
                double fare = capped(r, road) * vehicles;
                // meters keep ticking in traffic; app cabs surge
                double lo = r.getMode() == TravelMode.CAB ? 0.9 : 1.0, hi = r.getMode() == TravelMode.CAB ? 1.3 : 1.2;
                return Optional.of(new Option(r.getMode(), r.getLabel(), minutes(road, kmh, 5), round(fare * lo), round(fare * hi),
                        false, vehicles, null, null, r.getNotes()));
            }
        }
    }

    private static double capped(FareRule r, double km) {
        double f = d(r.getBaseFare()) + Math.max(0, km - d(r.getBaseKm())) * d(r.getPerKm());
        return r.getMaxFare() == null ? f : Math.min(f, d(r.getMaxFare()));
    }

    private static int minutes(double km, double kmh, int extra) { return Math.max(1, (int) Math.round(km / kmh * 60) + extra); }
    /** Up to a sensible step for the size of the amount: 1 for dollars, 5 for rupees, 5,000 for dong. */
    private static int round(double v) {
        int step = v < 30 ? 1 : v < 2000 ? 5 : v < 20_000 ? 100 : 1000;
        return (int) (Math.ceil(v / step - 1e-9) * step);
    }
    private static int round5(double v) { return (int) (Math.ceil(v / 5.0) * 5); }
    private static double d(BigDecimal b) { return b == null ? 0 : b.doubleValue(); }
}

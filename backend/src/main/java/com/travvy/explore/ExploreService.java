package com.travvy.explore;

import com.travvy.domain.FareRule;
import com.travvy.domain.Place;
import com.travvy.domain.PlaceCategory;
import com.travvy.explore.ExploreDto.*;
import com.travvy.repo.FareRuleRepository;
import com.travvy.repo.PlaceRepository;
import com.travvy.web.ApiException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ExploreService {
    static final double MAX_RADIUS_KM = 25, DEFAULT_RADIUS_KM = 5, AROUND_KM = 2;

    private final PlaceRepository places;
    private final FareRuleRepository fares;
    private final WorldCities cities;

    public ExploreService(PlaceRepository places, FareRuleRepository fares, WorldCities cities) {
        this.cities = cities;
        this.places = places;
        this.fares = fares;
    }

    public record Query(Double lat, Double lng, Double radiusKm, String categories, String q, Integer people, Integer limit) {}

    public Meta meta() {
        List<StartPoint> starts = places.findByActiveTrueAndStartPointTrueOrderByCityAscNameAsc().stream()
                .map(p -> new StartPoint(p.getId(), p.getCity(), p.getName(), p.getCategory(), p.getLat(), p.getLng())).toList();
        return new Meta(places.activeCities(), List.of(PlaceCategory.values()), starts);
    }

    /** @param live how the lookup of live places went, passed on to the page */
    public NearbyResult nearby(Query query, LivePlaces.State live) {
        double lat = coordinate(query.lat(), 90, "lat"), lng = coordinate(query.lng(), 180, "lng");
        double radius = query.radiusKm() == null ? DEFAULT_RADIUS_KM : query.radiusKm();
        if (!(radius >= 0.2 && radius <= MAX_RADIUS_KM)) throw ApiException.bad("Radius must be between 0.2 and 25 km.");
        int people = people(query.people());
        int limit = query.limit() == null ? 60 : Math.max(1, Math.min(100, query.limit()));
        Set<PlaceCategory> cats = categories(query.categories());
        String q = query.q() == null ? "" : query.q().trim().toLowerCase(Locale.ROOT);
        if (q.length() > 80) throw ApiException.bad("Search text is too long.");

        Context ctx = new Context(lat, lng, radius + METRO_MARGIN_KM);
        List<NearbyPlace> results = ctx.inBox.stream()
                .filter(p -> cats.isEmpty() || cats.contains(p.getCategory()))
                .filter(p -> q.isEmpty() || matches(p, q))
                .map(p -> new AbstractMap.SimpleEntry<>(p, Geo.km(lat, lng, p.getLat(), p.getLng())))
                .filter(e -> e.getValue() <= radius && e.getValue() > 0.02) // skip the spot you're standing on
                .sorted(Map.Entry.comparingByValue())
                .limit(limit)
                .map(e -> ctx.nearby(e.getKey(), e.getValue(), people))
                .toList();
        WorldCities.City near = cities.nearest(lat, lng);
        return new NearbyResult(Geo.round(lat, 5), Geo.round(lng, 5), radius, people, near == null ? null : near.label(), live, results);
    }

    /** Starting points anywhere: our own landmarks by name, then every city in the world. */
    public List<Spot> search(String q) {
        String text = q == null ? "" : q.trim();
        if (text.length() < 2) return List.of();
        if (text.length() > 80) throw ApiException.bad("Search text is too long.");
        List<Spot> out = new ArrayList<>(cities.search(text, 6).stream()
                .map(c -> new Spot(c.name(), c.country(), c.countryCode(), "CITY", c.lat(), c.lng())).toList());
        places.findNamed("%" + text.toLowerCase(Locale.ROOT).replace("%", "").replace("_", "") + "%", PageRequest.of(0, 5)).stream()
                .map(p -> new Spot(p.getName(), p.getCity(), p.getCountry(), p.getCategory().name(), p.getLat(), p.getLng())).forEach(out::add);
        return out;
    }

    /** How to get from one point to another, anywhere in the world. */
    public TravelAdvisor.Plan route(Double fromLat, Double fromLng, Double toLat, Double toLng, Integer peopleParam) {
        double la = coordinate(fromLat, 90, "lat"), ln = coordinate(fromLng, 180, "lng");
        Place to = new Place();
        to.setCity("");
        to.setLat(coordinate(toLat, 90, "lat"));
        to.setLng(coordinate(toLng, 180, "lng"));
        return new Context(la, ln, METRO_MARGIN_KM, to).plan(la, ln, to, people(peopleParam));
    }

    public PlaceDetail detail(long id, Double lat, Double lng, Integer peopleParam) {
        Place p = places.findById(id).filter(Place::isActive).orElseThrow(ApiException::notFound);
        int people = people(peopleParam);
        TravelAdvisor.Plan plan = null;
        if (lat != null || lng != null) {
            double la = coordinate(lat, 90, "lat"), ln = coordinate(lng, 180, "lng");
            plan = new Context(la, ln, METRO_MARGIN_KM, p).plan(la, ln, p, people);
        }
        // what else is close to this place (from the place itself)
        Context around = new Context(p.getLat(), p.getLng(), AROUND_KM + METRO_MARGIN_KM);
        List<NearbyPlace> close = around.inBox.stream()
                .filter(o -> !o.getId().equals(p.getId()) && o.getCategory() != PlaceCategory.TRANSIT)
                .map(o -> new AbstractMap.SimpleEntry<>(o, Geo.km(p.getLat(), p.getLng(), o.getLat(), o.getLng())))
                .filter(e -> e.getValue() <= AROUND_KM)
                .sorted(Map.Entry.comparingByValue())
                .limit(6)
                .map(e -> around.nearby(e.getKey(), e.getValue(), people))
                .toList();
        return new PlaceDetail(PlaceCard.of(p), p.getDescription(), p.getTips(), p.getVisitMins(), plan, close);
    }

    // ---------- internals ----------

    /** Metro stations just outside the search radius still matter for "walk to the station". */
    static final double METRO_MARGIN_KM = 1.5;

    /** Places, metro stations and fare rules, loaded once per request around an origin. */
    private final class Context {
        final double originLat, originLng;
        final List<Place> inBox;
        final List<TravelAdvisor.Station> stations;
        final Map<String, List<FareRule>> rulesByCity = new HashMap<>();

        /** @param extra destinations outside the box whose nearby stations are also needed */
        Context(double lat, double lng, double km, Place... extra) {
            this.originLat = lat;
            this.originLng = lng;
            this.inBox = box(lat, lng, km);
            Map<String, Place> stationPlaces = new LinkedHashMap<>();
            List<Place> source = new ArrayList<>(inBox);
            for (Place e : extra) source.addAll(box(e.getLat(), e.getLng(), METRO_MARGIN_KM));
            source.stream().filter(ExploreService::isMetroStation).forEach(st -> stationPlaces.putIfAbsent(st.getName(), st));
            this.stations = stationPlaces.values().stream()
                    .map(st -> new TravelAdvisor.Station(st.getName(), st.getLat(), st.getLng())).toList();
        }

        NearbyPlace nearby(Place p, double km, int people) {
            TravelAdvisor.Plan plan = plan(originLat, originLng, p, people);
            TravelAdvisor.Option best = plan.options().stream().filter(o -> o.mode() == plan.recommended()).findFirst().orElse(null);
            return new NearbyPlace(PlaceCard.of(p), plan.straightKm(), plan.roadKm(), best, plan.currency());
        }

        TravelAdvisor.Plan plan(double fromLat, double fromLng, Place to, int people) {
            List<FareRule> own = rulesByCity.computeIfAbsent(to.getCity().toLowerCase(Locale.ROOT),
                    c -> c.isEmpty() ? List.of() : fares.findByCityIgnoreCaseAndActiveTrue(to.getCity()));
            // cities with their own fare rules are priced in rupees; elsewhere, typical local prices for the country
            String country = !own.isEmpty() ? "IN" : to.getCountry() != null ? to.getCountry() : countryNear(to);
            List<FareRule> rules = !own.isEmpty() ? own : WorldFares.rules(country);
            return TravelAdvisor.plan(Geo.km(fromLat, fromLng, to.getLat(), to.getLng()), people, rules,
                    nearest(fromLat, fromLng), nearest(to.getLat(), to.getLng()), WorldFares.currency(country));
        }

        private String countryNear(Place p) {
            WorldCities.City c = cities.nearest(p.getLat(), p.getLng());
            return c == null ? "" : c.countryCode();
        }

        TravelAdvisor.NearStation nearest(double lat, double lng) {
            return stations.stream().map(st -> new TravelAdvisor.NearStation(st, Geo.km(lat, lng, st.lat(), st.lng())))
                    .min(Comparator.comparingDouble(TravelAdvisor.NearStation::km)).orElse(null);
        }
    }

    private List<Place> box(double lat, double lng, double km) {
        return places.findInBox(lat - Geo.latDeg(km), lat + Geo.latDeg(km), lng - Geo.lngDeg(km, lat), lng + Geo.lngDeg(km, lat));
    }

    static boolean isMetroStation(Place p) {
        return p.getCategory() == PlaceCategory.TRANSIT && (p.getName().toLowerCase(Locale.ROOT).contains("metro") || LivePlaces.METRO.equals(p.getSummary()));
    }

    private static boolean matches(Place p, String q) {
        return p.getName().toLowerCase(Locale.ROOT).contains(q)
                || (p.getSummary() != null && p.getSummary().toLowerCase(Locale.ROOT).contains(q))
                || (p.getAddress() != null && p.getAddress().toLowerCase(Locale.ROOT).contains(q))
                || p.getCategory().name().toLowerCase(Locale.ROOT).contains(q);
    }

    private static double coordinate(Double v, double max, String name) {
        if (v == null || v.isNaN() || v < -max || v > max)
            throw ApiException.bad("Please share a valid location (" + name + ").");
        return v;
    }

    private static int people(Integer p) {
        if (p == null) return 2;
        if (p < 1 || p > 20) throw ApiException.bad("Group size must be 1-20.");
        return p;
    }

    private static Set<PlaceCategory> categories(String s) {
        if (s == null || s.isBlank()) return Set.of();
        try {
            return Arrays.stream(s.split(",")).map(String::trim).filter(x -> !x.isEmpty())
                    .map(x -> PlaceCategory.valueOf(x.toUpperCase(Locale.ROOT))).collect(Collectors.toSet());
        } catch (IllegalArgumentException e) {
            throw ApiException.bad("Unknown category.");
        }
    }
}

package com.travvy.explore;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travvy.domain.Place;
import com.travvy.domain.PlaceCategory;
import com.travvy.repo.PlaceRepository;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Fills in real places anywhere in the world from OpenStreetMap (Overpass API), the first time someone looks there.
 * The world is cut into squares of about 5 km. Each is looked up once a month and kept in the places table, so most
 * requests never leave our database. Only the centre of the square is sent out, never the traveller's position.
 */
@Service
public class LivePlaces {
    /** OFF: not needed or switched off. OK: places are loaded. UNAVAILABLE: the lookup failed; try again later. */
    public enum State { OFF, OK, UNAVAILABLE }

    static final String METRO = "Metro station";
    private static final Logger LOG = LoggerFactory.getLogger(LivePlaces.class);
    private static final double CELL = 0.05;
    private static final int KEEP_DAYS = 30, MAX_LOOKUPS_PER_10_MIN = 40;
    private static final Duration RETRY = Duration.ofMinutes(5);

    private final PlaceRepository places;
    private final WorldCities cities;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final String url;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper json = new ObjectMapper();
    private final Map<String, Object> locks = new ConcurrentHashMap<>();
    private final Map<String, Instant> failed = new ConcurrentHashMap<>();
    private final Deque<Instant> recent = new ArrayDeque<>();

    public LivePlaces(PlaceRepository places, WorldCities cities, JdbcTemplate jdbc, TransactionTemplate tx,
                      @Value("${travvy.live-places-url:}") String url) {
        this.places = places;
        this.cities = cities;
        this.jdbc = jdbc;
        this.tx = tx;
        this.url = url;
    }

    /** Makes sure the square around this point has been looked up. Never fails: the page works without it. */
    public State prepare(Double lat, Double lng) {
        if (url.isBlank() || lat == null || lng == null || !(Math.abs(lat) <= 85) || !(Math.abs(lng) <= 180)) return State.OFF;
        long row = Math.round(lat / CELL), col = Math.round(lng / CELL);
        String cell = row + ":" + col;
        if (known(cell)) return State.OK;
        double cLat = row * CELL, cLng = col * CELL;
        Instant last = failed.get(cell);
        if (last != null && last.isAfter(Instant.now().minus(RETRY))) return State.UNAVAILABLE;
        try {
            synchronized (locks.computeIfAbsent(cell, k -> new Object())) { // one lookup per square, others wait for it
                if (known(cell)) return State.OK;
                if (failed.get(cell) != null && failed.get(cell).isAfter(Instant.now().minus(RETRY))) return State.UNAVAILABLE;
                if (!allowed()) return State.UNAVAILABLE;
                List<Place> found = parse(fetch(cLat, cLng));
                tx.executeWithoutResult(s -> save(cell, cLat, cLng, found));
                failed.remove(cell);
                LOG.info("Loaded {} live places for square {}", found.size(), cell);
            }
            return State.OK;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            if (failed.size() > 5000) failed.clear();
            failed.put(cell, Instant.now());
            LOG.warn("Live places lookup failed for square {}: {}", cell, e.toString());
            return State.UNAVAILABLE;
        } finally { locks.remove(cell); }
    }

    private boolean known(String cell) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM place_squares WHERE cell = ? AND loaded_at > now() - make_interval(days => ?)", Integer.class, cell, KEEP_DAYS);
        return n != null && n > 0;
    }

    /** A shared public service sits behind this, so there is a ceiling on how often we call it. */
    private boolean allowed() {
        synchronized (recent) {
            Instant now = Instant.now();
            while (!recent.isEmpty() && recent.peek().isBefore(now.minusSeconds(600))) recent.poll();
            if (recent.size() >= MAX_LOOKUPS_PER_10_MIN) return false;
            recent.add(now);
            return true;
        }
    }

    private String fetch(double lat, double lng) throws Exception {
        String at = String.format(Locale.ROOT, ",%.3f,%.3f)", lat, lng), near = "(around:7000" + at, close = "(around:3500" + at;
        String q = "[out:json][timeout:12];"
                + "nwr[tourism~\"^(attraction|museum|viewpoint|zoo|theme_park|aquarium)$\"][name][wikidata]" + near + ";out center 35;"
                + "nwr[historic~\"^(monument|castle|fort|palace|ruins)$\"][name][wikidata]" + near + ";out center 15;"
                + "nwr[amenity=place_of_worship][name][wikidata]" + near + ";out center 15;"
                + "nwr[shop=mall][name]" + near + ";out center 10;"
                + "nwr[amenity=marketplace][name]" + near + ";out center 10;"
                + "nwr[leisure=park][name][wikidata]" + near + ";out center 12;"
                + "nwr[railway=station][name]" + near + ";out center 30;"
                + "nwr[amenity=hospital][name]" + near + ";out center 10;"
                + "nwr[amenity~\"^(restaurant|cafe)$\"][name][cuisine]" + close + ";out center 80;"
                + "nwr[tourism~\"^(hotel|guest_house|hostel|motel|apartment)$\"][name]" + close + ";out center 60;";
        HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(18))
                .header("Content-Type", "application/x-www-form-urlencoded").header("User-Agent", "travel-web-app/1.0")
                .POST(HttpRequest.BodyPublishers.ofString("data=" + URLEncoder.encode(q, StandardCharsets.UTF_8))).build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 200) throw new IllegalStateException("HTTP " + res.statusCode());
        return res.body();
    }

    // ---------- reading the answer ----------

    List<Place> parse(String body) throws Exception {
        JsonNode root = json.readTree(body);
        if (!root.path("elements").isArray()) throw new IllegalStateException("unexpected answer");
        // a timeout is reported inside a normal answer
        if (root.path("elements").isEmpty() && root.path("remark").asText("").contains("error")) throw new IllegalStateException("lookup timed out");
        List<Place> out = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (JsonNode e : root.path("elements")) {
            JsonNode t = e.path("tags"), at = e.has("center") ? e.path("center") : e;
            String ref = e.path("type").asText() + "/" + e.path("id").asText();
            String name = first(t, "name:en", "int_name", "name");
            if (name == null || !at.path("lat").isNumber() || !at.path("lon").isNumber() || !seen.add(ref)) continue;
            Place p = new Place();
            p.setSource("OSM");
            p.setOsmRef(ref);
            p.setName(cut(name, 160));
            p.setLat(at.path("lat").asDouble());
            p.setLng(at.path("lon").asDouble());
            describe(p, t);
            p.setAddress(cut(address(t), 255));
            p.setOpenHours(cut(first(t, "opening_hours"), 160));
            p.setEntryFee(switch (t.path("fee").asText("")) { case "no" -> "Free entry"; case "yes" -> "Ticket needed"; default -> null; });
            p.setWebsite(website(first(t, "website", "contact:website")));
            p.setPhone(phone(first(t, "phone", "contact:phone")));
            WorldCities.City c = cities.nearest(p.getLat(), p.getLng());
            p.setCity(c == null ? "Elsewhere" : cut(c.name(), 80));
            p.setCountry(c == null ? null : c.countryCode());
            out.add(p);
        }
        return out;
    }

    private static void describe(Place p, JsonNode t) {
        String amenity = t.path("amenity").asText(""), tourism = t.path("tourism").asText("");
        if (t.path("railway").asText("").equals("station")) {
            boolean metro = Set.of("subway", "light_rail").contains(t.path("station").asText("")) || t.path("subway").asText("").equals("yes");
            set(p, PlaceCategory.TRANSIT, metro ? METRO : "Railway station");
        } else if (amenity.equals("place_of_worship")) {
            String r = t.path("religion").asText("");
            set(p, PlaceCategory.TEMPLE, switch (r) {
                case "christian" -> "Church"; case "muslim" -> "Mosque"; case "hindu" -> "Hindu temple"; case "buddhist" -> "Buddhist temple";
                case "sikh" -> "Gurdwara"; case "jewish" -> "Synagogue"; case "shinto" -> "Shinto shrine"; case "jain" -> "Jain temple"; default -> "Place of worship";
            });
        } else if (amenity.equals("restaurant") || amenity.equals("cafe")) {
            String cuisine = t.path("cuisine").asText("").split(";")[0].replace('_', ' ').trim();
            String kind = amenity.equals("cafe") ? "café" : "restaurant";
            String diet = switch (t.path("diet:vegetarian").asText("")) { case "only" -> ", vegetarian only"; case "yes" -> ", vegetarian dishes"; default -> ""; };
            set(p, PlaceCategory.FOOD, (cuisine.isEmpty() ? upper(kind) : upper(cuisine) + " " + kind) + diet);
        } else if (STAYS.containsKey(tourism)) {
            String stars = t.path("stars").asText("").trim();
            set(p, PlaceCategory.STAY, stars.matches("[1-5]") ? stars + "-star " + STAYS.get(tourism).toLowerCase(Locale.ROOT) : STAYS.get(tourism));
        } else if (t.path("shop").asText("").equals("mall")) set(p, PlaceCategory.MALL, "Shopping mall");
        else if (amenity.equals("marketplace")) set(p, PlaceCategory.MARKET, "Market");
        else if (amenity.equals("hospital")) set(p, PlaceCategory.HEALTH, t.path("emergency").asText("").equals("yes") ? "Hospital with emergency care" : "Hospital");
        else if (t.path("leisure").asText("").equals("park") && tourism.isEmpty()) set(p, PlaceCategory.PARK, "Park");
        else set(p, PlaceCategory.SIGHT, tourism.isEmpty() || tourism.equals("attraction")
                    ? t.has("historic") ? upper(t.path("historic").asText().replace('_', ' ').replace("yes", "historic place")) : "Attraction" : upper(tourism.replace('_', ' ')));
    }

    private static final Map<String, String> STAYS = Map.of("hotel", "Hotel", "guest_house", "Guest house", "hostel", "Hostel", "motel", "Motel", "apartment", "Holiday apartment");

    /** Anyone can edit OpenStreetMap, so only plain web addresses are let through to our links. */
    static String website(String s) {
        if (s == null) return null;
        String u = s.split(";")[0].trim();
        if (!u.contains("://") && u.matches("[\\w-]+(\\.[\\w-]+)+(/.*)?")) u = "https://" + u;
        try {
            URI uri = URI.create(u);
            boolean web = "https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme());
            return web && uri.getHost() != null && uri.getUserInfo() == null && u.length() <= 300 ? u : null;
        } catch (IllegalArgumentException e) { return null; }
    }

    static String phone(String s) {
        if (s == null) return null;
        String n = s.split("[;,]")[0].trim();
        return n.matches("\\+?[\\d ()./-]{5,40}") ? n : null;
    }

    private static void set(Place p, PlaceCategory c, String summary) { p.setCategory(c); p.setSummary(cut(summary, 255)); }

    /** Adds new places and refreshes known ones; skips what we already describe ourselves. */
    private void save(String cell, double lat, double lng, List<Place> found) {
        List<Place> ours = places.findInBox(lat - 0.1, lat + 0.1, lng - Geo.lngDeg(11, lat), lng + Geo.lngDeg(11, lat)).stream()
                .filter(p -> p.getSource().equals("TRAVVY")).toList();
        Map<String, Place> known = new HashMap<>();
        places.findByOsmRefIn(found.stream().map(Place::getOsmRef).toList()).forEach(p -> known.put(p.getOsmRef(), p));
        List<Place> kept = new ArrayList<>();
        for (Place p : found) {
            if (known.containsKey(p.getOsmRef())) {
                Place old = known.get(p.getOsmRef());
                old.setName(p.getName()); old.setCategory(p.getCategory()); old.setSummary(p.getSummary());
                old.setOpenHours(p.getOpenHours()); old.setWebsite(p.getWebsite()); old.setPhone(p.getPhone()); old.setLat(p.getLat()); old.setLng(p.getLng());
                continue;
            }
            if (same(p, ours) || same(p, kept)) continue;
            kept.add(p);
        }
        places.saveAll(kept);
        jdbc.update("INSERT INTO place_squares (cell) VALUES (?) ON CONFLICT (cell) DO UPDATE SET loaded_at = now()", cell);
    }

    private static boolean same(Place p, List<Place> others) {
        String n = WorldCities.fold(p.getName());
        return others.stream().anyMatch(o -> {
            // "Rossio" the station is not "Rossio Market"
            if ((p.getCategory() == PlaceCategory.TRANSIT) != (o.getCategory() == PlaceCategory.TRANSIT)) return false;
            String m = WorldCities.fold(o.getName());
            return (m.contains(n) || n.contains(m)) && Geo.km(p.getLat(), p.getLng(), o.getLat(), o.getLng()) < 0.4;
        });
    }

    private static String address(JsonNode t) {
        String street = first(t, "addr:street"), no = first(t, "addr:housenumber");
        return street == null ? null : no == null ? street : no + " " + street;
    }

    private static String first(JsonNode t, String... keys) {
        for (String k : keys) if (!t.path(k).asText("").isBlank()) return t.path(k).asText().trim();
        return null;
    }

    private static String cut(String s, int max) { return s == null || s.length() <= max ? s : s.substring(0, max - 1) + "…"; }
    private static String upper(String s) { return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1); }
}

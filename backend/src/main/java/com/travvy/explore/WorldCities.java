package com.travvy.explore;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Every city with 15,000 people or more (about 23,000), bundled with the app so that finding a starting point
 * anywhere in the world needs no outside service. Data: GeoNames, CC BY 4.0. Ordered by population.
 */
@Component
public class WorldCities {
    public record City(String name, String countryCode, double lat, double lng, int population, String timeZone) {
        public String country() { return countryName(countryCode); }
        public String label() { return name + ", " + country(); }
    }

    private record Entry(City city, String key, String country) {}

    /** Other names people type. */
    private static final Map<String, String> ALIASES = Map.ofEntries(
            Map.entry("bangalore", "bengaluru"), Map.entry("bombay", "mumbai"), Map.entry("calcutta", "kolkata"), Map.entry("madras", "chennai"),
            Map.entry("new york", "new york city"), Map.entry("nyc", "new york city"), Map.entry("saigon", "ho chi minh city"), Map.entry("goa", "panaji"),
            Map.entry("bali", "denpasar"), Map.entry("washington dc", "washington"), Map.entry("kiev", "kyiv"), Map.entry("peking", "beijing"),
            Map.entry("cochin", "kochi"), Map.entry("mysore", "mysuru"), Map.entry("trivandrum", "thiruvananthapuram"), Map.entry("mecca", "makkah"));

    private final List<Entry> entries = new ArrayList<>(24_000);

    public WorldCities() {
        try (var in = new BufferedReader(new InputStreamReader(
                WorldCities.class.getResourceAsStream("/geo/cities.tsv"), StandardCharsets.UTF_8))) {
            for (String line; (line = in.readLine()) != null; ) {
                String[] f = line.split("\t");
                City c = new City(f[0], f[1].intern(), Double.parseDouble(f[2]), Double.parseDouble(f[3]), Integer.parseInt(f[4]), f[5].intern());
                entries.add(new Entry(c, fold(f[0]), fold(c.country()).intern()));
            }
        } catch (IOException e) { throw new UncheckedIOException(e); }
    }

    /** "paris", "paris fr", "Paris, France": exact names first, then the biggest cities. */
    public List<City> search(String text, int limit) {
        String q = fold(text);
        if (q.length() < 2) return List.of();
        String alias = ALIASES.get(q);
        List<Entry> hits = new ArrayList<>(entries.stream().filter(e -> matches(e, q)).toList());
        if (alias != null) hits.addAll(entries.stream().filter(e -> e.key.equals(alias)).toList());
        // stable sort: the list is already in population order
        hits.sort(Comparator.comparingInt((Entry e) -> e.key.equals(alias) ? 0 : e.key.equals(q) || (e.key + " " + e.country).equals(q) ? 1 : e.key.startsWith(q) ? 2 : 3));
        return hits.stream().map(Entry::city).distinct().limit(limit).toList();
    }

    private static boolean matches(Entry e, String q) {
        if (e.key.startsWith(q) || e.key.contains(" " + q)) return true;
        // city followed by the start of a country name or its two-letter code
        if (!q.startsWith(e.key + " ")) return false;
        String rest = q.substring(e.key.length() + 1);
        return e.country.startsWith(rest) || e.city.countryCode().equalsIgnoreCase(rest);
    }

    /** The closest city, or null in the middle of nowhere (more than 200 km from any). */
    public City nearest(double lat, double lng) {
        City best = null;
        double bestKm = 200;
        for (Entry e : entries) {
            if (Math.abs(e.city.lat() - lat) > 2) continue;
            double km = Geo.km(lat, lng, e.city.lat(), e.city.lng());
            if (km < bestKm) { bestKm = km; best = e.city; }
        }
        return best;
    }

    /** Local time at a point: that of the closest city, or by longitude far out at sea. */
    public ZoneId zone(double lat, double lng) {
        City c = nearest(lat, lng);
        if (c != null) {
            try { return ZoneId.of(c.timeZone()); } catch (DateTimeException e) { /* a zone this Java doesn't know: fall through */ }
        }
        return ZoneOffset.ofHours((int) Math.round(lng / 15));
    }

    public static String countryName(String code) { return Locale.of("", code).getDisplayCountry(Locale.ENGLISH); }

    static String fold(String s) {
        String plain = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        return String.join(" ", Arrays.stream(plain.split("[^\\p{L}\\p{N}]+")).filter(x -> !x.isEmpty()).toList());
    }
}

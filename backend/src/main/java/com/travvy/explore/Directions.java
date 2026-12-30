package com.travvy.explore;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travvy.web.ApiException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Street routes with turns, from any OSRM server. The server is asked by us, not by the visitor's browser, and with
 * the start rounded to about 100 m, so it never learns who asked. Answers are kept in memory for an hour.
 */
@Service
public class Directions {
    /** OFF: switched off. TOO_FAR: further than anyone would go by road in one go. UNAVAILABLE: try again later. */
    public enum State { OK, OFF, TOO_FAR, NO_ROUTE, UNAVAILABLE }

    /** @param line points as [lng, lat] */
    public record Route(State state, int meters, int minutes, List<double[]> line, List<Step> steps) {
        static Route none(State s) { return new Route(s, 0, 0, List.of(), List.of()); }
    }

    /** @param meters how far to go after this turn */
    public record Step(String text, String turn, int meters, double lng, double lat) {}

    private static final Logger LOG = LoggerFactory.getLogger(Directions.class);
    private static final Map<String, String> PROFILE = Map.of("CAR", "car", "BIKE", "bike", "WALK", "foot");
    private static final Map<String, Integer> MAX_KM = Map.of("CAR", 600, "BIKE", 80, "WALK", 30);
    private static final int KEEP = 500, MAX_PER_MINUTE = 50;

    private record Kept(Route route, Instant at) {}

    private final String url;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final Deque<Instant> recent = new ArrayDeque<>();
    private final Map<String, Kept> kept = Collections.synchronizedMap(new LinkedHashMap<>(64, 0.75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, Kept> e) { return size() > KEEP; }
    });

    public Directions(@Value("${travvy.routing-url:}") String url) { this.url = url; }

    public Route route(Double fromLat, Double fromLng, Double toLat, Double toLng, String modeParam) {
        String mode = modeParam.toUpperCase(Locale.ROOT), profile = PROFILE.get(mode);
        if (profile == null) throw ApiException.bad("Choose car, bike or walk.");
        double la = ExploreService.coordinate(fromLat, 90, "lat"), ln = ExploreService.coordinate(fromLng, 180, "lng");
        double tla = ExploreService.coordinate(toLat, 90, "lat"), tln = ExploreService.coordinate(toLng, 180, "lng");
        if (Geo.km(la, ln, tla, tln) > MAX_KM.get(mode)) return Route.none(State.TOO_FAR);
        if (url.isBlank()) return Route.none(State.OFF);
        String path = String.format(Locale.ROOT, "%.3f,%.3f;%.5f,%.5f", ln, la, tln, tla), key = profile + path;
        Kept k = kept.get(key);
        if (k != null && k.at().isAfter(Instant.now().minusSeconds(3600))) return k.route();
        if (!allowed()) return Route.none(State.UNAVAILABLE);
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url.replace("PROFILE", profile) + path + "?overview=full&geometries=geojson&steps=true"))
                    .timeout(Duration.ofSeconds(12)).header("User-Agent", "travel-web-app/1.0").GET().build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200 && res.statusCode() != 400) throw new IllegalStateException("HTTP " + res.statusCode());
            Route r = parse(res.body());
            kept.put(key, new Kept(r, Instant.now()));
            return r;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            LOG.warn("Route lookup failed: {}", e.getClass().getSimpleName()); // no positions in the logs
            return Route.none(State.UNAVAILABLE);
        }
    }

    /** The default server is shared by everyone, so there is a ceiling on how often we call it. */
    private boolean allowed() {
        synchronized (recent) {
            Instant now = Instant.now();
            while (!recent.isEmpty() && recent.peek().isBefore(now.minusSeconds(60))) recent.poll();
            if (recent.size() >= MAX_PER_MINUTE) return false;
            recent.add(now);
            return true;
        }
    }

    static Route parse(String body) throws Exception {
        JsonNode root = new ObjectMapper().readTree(body);
        String code = root.path("code").asText();
        if (code.equals("NoRoute") || code.equals("NoSegment")) return Route.none(State.NO_ROUTE);
        JsonNode r = root.path("routes").path(0);
        if (!code.equals("Ok") || r.isMissingNode()) throw new IllegalStateException("unexpected answer");
        List<double[]> line = new ArrayList<>();
        for (JsonNode c : r.path("geometry").path("coordinates")) line.add(new double[]{c.path(0).asDouble(), c.path(1).asDouble()});
        if (line.size() < 2) return Route.none(State.NO_ROUTE);
        List<Step> steps = new ArrayList<>();
        for (JsonNode leg : r.path("legs")) for (JsonNode s : leg.path("steps")) {
            JsonNode m = s.path("maneuver");
            String type = m.path("type").asText(), mod = m.path("modifier").asText("");
            String road = s.path("name").asText("").isBlank() ? s.path("ref").asText("") : s.path("name").asText();
            int meters = (int) Math.round(s.path("distance").asDouble());
            // a road that only changes its name needs no turn: add it to the step before
            if (!steps.isEmpty() && (type.equals("new name") || type.equals("notification") || (type.equals("continue") && mod.equals("straight")))) {
                Step p = steps.remove(steps.size() - 1);
                steps.add(new Step(p.text(), p.turn(), p.meters() + meters, p.lng(), p.lat()));
                continue;
            }
            String turn = type.equals("arrive") ? "arrive" : type.startsWith("rota") || type.startsWith("roundabout") ? "roundabout" : mod.isEmpty() || type.equals("depart") ? "straight" : mod;
            steps.add(new Step(say(type, mod, road, m.path("exit").asInt(0)), turn, meters,
                    m.path("location").path(0).asDouble(), m.path("location").path(1).asDouble()));
        }
        return new Route(State.OK, (int) Math.round(r.path("distance").asDouble()), Math.max(1, (int) Math.ceil(r.path("duration").asDouble() / 60)), line, steps);
    }

    static String say(String type, String mod, String road, int exit) {
        String onto = road.isBlank() ? "" : " onto " + road;
        String side = mod.contains("left") ? "left" : mod.contains("right") ? "right" : "";
        return switch (type) {
            case "depart" -> road.isBlank() ? "Start here" : "Start on " + road;
            case "arrive" -> side.isEmpty() ? "You have arrived" : "You have arrived; it's on the " + side;
            case "roundabout", "rotary" -> (exit > 0 ? "At the roundabout, take the " + ordinal(exit) + " exit" : "Enter the roundabout") + onto;
            case "exit roundabout", "exit rotary" -> "Leave the roundabout" + onto;
            case "merge" -> "Merge" + onto;
            case "on ramp" -> "Take the ramp" + (side.isEmpty() ? "" : " on the " + side) + onto;
            case "off ramp" -> "Take the exit" + (side.isEmpty() ? "" : " on the " + side) + onto;
            case "fork" -> "Keep " + (side.isEmpty() ? "straight" : side) + onto;
            default -> switch (mod) {
                case "uturn" -> "Turn around" + onto;
                case "slight left", "slight right" -> "Keep " + side + onto;
                case "sharp left", "sharp right" -> "Turn sharp " + side + onto;
                case "left", "right" -> "Turn " + side + onto;
                default -> "Go straight" + onto;
            };
        };
    }

    private static String ordinal(int n) { return n + (n == 1 ? "st" : n == 2 ? "nd" : n == 3 ? "rd" : "th"); }
}

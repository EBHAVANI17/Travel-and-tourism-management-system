package com.travvy.money;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Daily reference exchange rates, only for showing about what a rupee price is in the traveller's money.
 * Rates older than a week are not used: no conversion is better than a wrong one.
 */
@Service
public class FxRates {
    private static final Logger LOG = LoggerFactory.getLogger(FxRates.class);
    static final int MAX_AGE_DAYS = 7;
    private static final Duration REFRESH = Duration.ofHours(12), RETRY = Duration.ofSeconds(60);

    /** @param rates how much of each currency one rupee buys; empty when there is nothing recent */
    public record Rates(LocalDate asOf, Map<String, BigDecimal> rates) {}
    private static final Rates NONE = new Rates(null, Map.of());

    private final JdbcTemplate jdbc;
    private final String url;
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final AtomicBoolean busy = new AtomicBoolean();
    private volatile Rates current;
    private volatile Instant loadedAt = Instant.EPOCH, triedAt = Instant.EPOCH;

    public FxRates(JdbcTemplate jdbc, @Value("${travvy.fx-url:}") String url) { this.jdbc = jdbc; this.url = url; }

    @EventListener(ApplicationReadyEvent.class)
    void warmUp() { latest(); }

    /** What we have now. Never waits: an update, when due, happens in the background. */
    public Rates latest() {
        if (current == null) readSaved();
        Instant now = Instant.now();
        if (!url.isBlank() && loadedAt.isBefore(now.minus(REFRESH)) && triedAt.isBefore(now.minus(RETRY)) && busy.compareAndSet(false, true)) {
            triedAt = now;
            Thread.ofVirtual().name("fx-rates").start(() -> { try { refresh(); } finally { busy.set(false); } });
        }
        return usable(current, LocalDate.now()) ? current : NONE;
    }

    static boolean usable(Rates r, LocalDate today) { return r.asOf() != null && !r.asOf().isBefore(today.minusDays(MAX_AGE_DAYS)); }

    private synchronized void readSaved() {
        if (current != null) return;
        var saved = jdbc.query("SELECT as_of, rates, loaded_at FROM fx_rates", (r, i) -> {
            loadedAt = r.getTimestamp("loaded_at").toInstant();
            return parse("{\"base\":\"INR\",\"date\":\"" + r.getDate("as_of") + "\",\"rates\":" + r.getString("rates") + "}");
        });
        current = saved.isEmpty() ? NONE : saved.get(0);
    }

    void refresh() {
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(10)).header("User-Agent", "travel-web-app/1.0").build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) throw new IllegalStateException("HTTP " + res.statusCode());
            Rates r = parse(res.body());
            jdbc.update("INSERT INTO fx_rates (id, as_of, rates) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET as_of = excluded.as_of, rates = excluded.rates, loaded_at = now()",
                    java.sql.Date.valueOf(r.asOf()), json.writeValueAsString(r.rates()));
            current = r;
            loadedAt = Instant.now();
            LOG.info("Loaded {} exchange rates for {}", r.rates().size(), r.asOf());
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            LOG.warn("Exchange rates not updated: {}", e.toString());
        }
    }

    Rates parse(String body) {
        try {
            JsonNode root = json.readTree(body);
            if (!root.path("base").asText().equals("INR")) throw new IllegalStateException("rates are not for the rupee");
            Map<String, BigDecimal> out = new TreeMap<>();
            root.path("rates").fields().forEachRemaining(e -> {
                BigDecimal v = e.getValue().isNumber() ? e.getValue().decimalValue() : BigDecimal.ZERO;
                if (e.getKey().matches("[A-Z]{3}") && !e.getKey().equals("INR") && v.signum() > 0) out.put(e.getKey(), v);
            });
            if (out.isEmpty()) throw new IllegalStateException("no rates in the answer");
            return new Rates(LocalDate.parse(root.path("date").asText()), out);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalStateException("unreadable answer"); }
    }
}

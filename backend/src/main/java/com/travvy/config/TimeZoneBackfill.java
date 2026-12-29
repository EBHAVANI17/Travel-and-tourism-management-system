package com.travvy.config;

import com.travvy.explore.WorldCities;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/** Gives hotels and shops saved before time zones existed the zone of their location. Does nothing once all have one. */
@Component
public class TimeZoneBackfill implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    private final WorldCities cities;

    public TimeZoneBackfill(JdbcTemplate jdbc, WorldCities cities) { this.jdbc = jdbc; this.cities = cities; }

    @Override
    public void run(ApplicationArguments args) {
        for (String table : List.of("hotels", "rental_shops"))
            jdbc.query("SELECT id, lat, lng FROM " + table + " WHERE time_zone IS NULL",
                            (r, i) -> new Object[]{cities.zone(r.getDouble("lat"), r.getDouble("lng")).getId(), r.getLong("id")})
                    .forEach(x -> jdbc.update("UPDATE " + table + " SET time_zone = ? WHERE id = ?", x));
    }
}

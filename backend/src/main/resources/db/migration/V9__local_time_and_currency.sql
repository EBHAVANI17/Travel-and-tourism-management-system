-- Hotels and rental shops run on their own local time. Filled from the location when the app starts (TimeZoneBackfill).
ALTER TABLE hotels ADD COLUMN time_zone VARCHAR(64);
ALTER TABLE rental_shops ADD COLUMN time_zone VARCHAR(64);

-- The latest exchange rates, for showing prices in the traveller's currency. Bookings are always charged in rupees.
CREATE TABLE fx_rates (
    id        SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    as_of     DATE        NOT NULL,
    rates     TEXT        NOT NULL,
    loaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

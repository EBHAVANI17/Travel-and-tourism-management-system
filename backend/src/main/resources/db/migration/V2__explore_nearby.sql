-- Phase 2: Explore nearby. Points of interest and the fare rules behind "how to get there".
-- Distances use an indexed lat/lng box filter plus exact haversine in the API, which is fast at
-- city scale on any PostgreSQL. Switch to PostGIS (geography + GiST index) for very large datasets.

CREATE TABLE places (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    city          VARCHAR(80)  NOT NULL,
    name          VARCHAR(160) NOT NULL,
    category      VARCHAR(20)  NOT NULL CHECK (category IN ('SIGHT','TEMPLE','MALL','FOOD','PARK','MARKET','TRANSIT','HEALTH')),
    summary       VARCHAR(255) NOT NULL,
    description   TEXT,
    lat           DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng           DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
    address       VARCHAR(255),
    open_hours    VARCHAR(160),
    entry_fee     VARCHAR(120),
    tips          TEXT,
    visit_mins    INT CHECK (visit_mins BETWEEN 5 AND 1440),
    start_point   BOOLEAN NOT NULL DEFAULT FALSE,   -- offered as a "start from" landmark
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX places_geo_idx ON places (lat, lng) WHERE active;
CREATE INDEX places_city_idx ON places (LOWER(city));

-- One row per city and way of travelling. Admins edit these; every fare is shown as an estimate.
CREATE TABLE fare_rules (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    city          VARCHAR(80) NOT NULL,
    mode          VARCHAR(20) NOT NULL CHECK (mode IN ('WALK','METRO','AUTO','CAB','SCOOTER')),
    label         VARCHAR(80) NOT NULL,
    base_fare     NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (base_fare >= 0),
    base_km       NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (base_km >= 0),
    per_km        NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (per_km >= 0),
    max_fare      NUMERIC(8,2) CHECK (max_fare >= 0),
    avg_kmh       NUMERIC(5,1) NOT NULL CHECK (avg_kmh > 0),
    min_km        NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (min_km >= 0),   -- suggest only from this road distance
    max_km        NUMERIC(6,2) CHECK (max_km > 0),                       -- ...and up to this one
    seats         INT NOT NULL DEFAULT 1 CHECK (seats > 0),              -- people per vehicle
    per_day       BOOLEAN NOT NULL DEFAULT FALSE,                        -- base_fare is a daily rental price
    notes         VARCHAR(255),
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (city, mode)
);

INSERT INTO fare_rules (city, mode, label, base_fare, base_km, per_km, max_fare, avg_kmh, min_km, max_km, seats, per_day, notes) VALUES
('Bengaluru', 'WALK',    'Walk',                     0,   0,  0,  NULL, 4.5, 0,   2.0, 99, FALSE, 'Use footpaths and pedestrian crossings; carry water in the afternoon.'),
('Bengaluru', 'METRO',   'Namma Metro',              10,  2,  5,  90,   32,  2.5, NULL, 99, FALSE, 'Fare depends on stations. Buy a QR ticket in the Namma Metro app or at the counter.'),
('Bengaluru', 'AUTO',    'Auto-rickshaw',            36,  2,  18, NULL, 18,  0.8, 15, 3,  FALSE, 'Ask for the meter or book in an app. Night rides (10 pm–5 am) cost about 1.5×.'),
('Bengaluru', 'CAB',     'App cab',                  80,  2,  22, NULL, 18,  1.5, NULL, 4, FALSE, 'Ola, Uber or Namma Yatri. Prices rise at peak times.'),
('Bengaluru', 'SCOOTER', 'Self-drive scooter rental', 450, 0, 0,  NULL, 22,  5,   NULL, 2,  TRUE,  'Per day. Needs a valid driving licence; helmets are compulsory.');

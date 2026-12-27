-- Phase 3: vehicle rental partners, their vehicles, and traveller rental bookings.

ALTER TABLE users DROP CONSTRAINT chk_users_role;
ALTER TABLE users ADD CONSTRAINT chk_users_role CHECK (role IN ('TRAVELER', 'AGENCY', 'RENTAL', 'ADMIN'));

CREATE TABLE rental_shops (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    owner_id     BIGINT NOT NULL REFERENCES users(id),
    city         VARCHAR(80)  NOT NULL,
    name         VARCHAR(160) NOT NULL,
    lat          DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng          DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
    address      VARCHAR(255) NOT NULL,
    phone        VARCHAR(20)  NOT NULL,
    open_hours   VARCHAR(160),
    description  VARCHAR(1000),
    verified     BOOLEAN NOT NULL DEFAULT FALSE,   -- set by a Travvy admin after checking the business
    active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX rental_shops_geo_idx ON rental_shops (lat, lng) WHERE active;
CREATE INDEX rental_shops_owner_idx ON rental_shops (owner_id);

CREATE TABLE vehicles (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id           BIGINT NOT NULL REFERENCES rental_shops(id),
    type              VARCHAR(20) NOT NULL CHECK (type IN ('SCOOTER','MOTORBIKE','CAR','CAR_WITH_DRIVER')),
    model             VARCHAR(120) NOT NULL,
    seats             INT NOT NULL CHECK (seats BETWEEN 1 AND 20),
    price_per_hour    NUMERIC(10,2) CHECK (price_per_hour > 0),        -- NULL = daily rentals only
    price_per_day     NUMERIC(10,2) NOT NULL CHECK (price_per_day > 0),
    deposit           NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (deposit >= 0),
    min_hours         INT NOT NULL DEFAULT 1 CHECK (min_hours BETWEEN 1 AND 72),
    licence_required  BOOLEAN NOT NULL DEFAULT TRUE,
    includes          VARCHAR(255),                                   -- e.g. "2 helmets, 100 km/day"
    units             INT NOT NULL DEFAULT 1 CHECK (units BETWEEN 1 AND 500),
    image_url         VARCHAR(500),
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX vehicles_shop_idx ON vehicles (shop_id);

CREATE TABLE vehicle_bookings (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id),
    vehicle_id     BIGINT NOT NULL REFERENCES vehicles(id),
    start_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    end_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    units          INT NOT NULL CHECK (units > 0),
    total_amount   NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    deposit        NUMERIC(12,2) NOT NULL CHECK (deposit >= 0),
    contact_phone  VARCHAR(20) NOT NULL,
    notes          VARCHAR(500),
    status         VARCHAR(12) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','CONFIRMED','CANCELLED','COMPLETED')),
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT chk_vb_period CHECK (end_at > start_at)
);
-- availability checks look up overlapping bookings per vehicle
CREATE INDEX vehicle_bookings_vehicle_period_idx ON vehicle_bookings (vehicle_id, start_at, end_at) WHERE status IN ('PENDING','CONFIRMED');
CREATE INDEX vehicle_bookings_user_idx ON vehicle_bookings (user_id);

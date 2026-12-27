-- Phase 4: hotel and homestay partners, their rooms, and traveller stay bookings.

ALTER TABLE users DROP CONSTRAINT chk_users_role;
ALTER TABLE users ADD CONSTRAINT chk_users_role CHECK (role IN ('TRAVELER', 'AGENCY', 'RENTAL', 'HOTEL', 'ADMIN'));

CREATE TABLE hotels (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    owner_id      BIGINT NOT NULL REFERENCES users(id),
    kind          VARCHAR(12)  NOT NULL CHECK (kind IN ('HOTEL','HOMESTAY','HOSTEL','RESORT')),
    city          VARCHAR(80)  NOT NULL,
    name          VARCHAR(160) NOT NULL,
    stars         INT CHECK (stars BETWEEN 1 AND 5),                -- official star rating, if any
    lat           DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng           DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
    address       VARCHAR(255) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    check_in      TIME NOT NULL DEFAULT '12:00',
    check_out     TIME NOT NULL DEFAULT '11:00',
    amenities     VARCHAR(500),                                     -- comma separated, e.g. "Wi-Fi, AC, Parking"
    house_rules   VARCHAR(1000),
    description   VARCHAR(2000),
    image_url     VARCHAR(500),
    verified      BOOLEAN NOT NULL DEFAULT FALSE,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX hotels_geo_idx ON hotels (lat, lng) WHERE active;
CREATE INDEX hotels_owner_idx ON hotels (owner_id);

CREATE TABLE rooms (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hotel_id           BIGINT NOT NULL REFERENCES hotels(id),
    name               VARCHAR(120) NOT NULL,
    beds               VARCHAR(120),
    capacity           INT NOT NULL CHECK (capacity BETWEEN 1 AND 20),
    price_per_night    NUMERIC(10,2) NOT NULL CHECK (price_per_night > 0),   -- all taxes included
    weekend_price      NUMERIC(10,2) CHECK (weekend_price > 0),              -- Friday and Saturday nights; NULL = same
    breakfast_included BOOLEAN NOT NULL DEFAULT FALSE,
    total_rooms        INT NOT NULL DEFAULT 1 CHECK (total_rooms BETWEEN 1 AND 1000),
    active             BOOLEAN NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX rooms_hotel_idx ON rooms (hotel_id);

CREATE TABLE stay_bookings (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id),
    room_id        BIGINT NOT NULL REFERENCES rooms(id),
    check_in       DATE NOT NULL,
    check_out      DATE NOT NULL,
    rooms          INT NOT NULL CHECK (rooms > 0),
    guests         INT NOT NULL CHECK (guests > 0),
    total_amount   NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    contact_phone  VARCHAR(20) NOT NULL,
    notes          VARCHAR(500),
    status         VARCHAR(12) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','CONFIRMED','CANCELLED','COMPLETED')),
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT chk_sb_dates CHECK (check_out > check_in)
);
CREATE INDEX stay_bookings_room_dates_idx ON stay_bookings (room_id, check_in, check_out) WHERE status IN ('PENDING','CONFIRMED');
CREATE INDEX stay_bookings_user_idx ON stay_bookings (user_id);

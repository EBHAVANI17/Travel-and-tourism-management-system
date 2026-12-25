-- Travvy schema (MySQL 8; also runs on H2 in MySQL mode for local dev/tests)

CREATE TABLE IF NOT EXISTS users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    email         VARCHAR(160) NOT NULL UNIQUE,
    phone         VARCHAR(20),
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(10)  NOT NULL DEFAULT 'TRAVELER',
    company_name  VARCHAR(160),
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_role CHECK (role IN ('TRAVELER', 'AGENCY', 'ADMIN'))
);

CREATE TABLE IF NOT EXISTS packages (
    package_id     INT AUTO_INCREMENT PRIMARY KEY,
    agency_id      INT NOT NULL,
    package_name   VARCHAR(120)  NOT NULL,
    location       VARCHAR(120)  NOT NULL,
    category       VARCHAR(40)   NOT NULL,
    summary        VARCHAR(255)  NOT NULL,
    description    TEXT          NOT NULL,
    itinerary      TEXT,
    inclusions     TEXT,
    exclusions     TEXT,
    travel_tips    TEXT,
    best_season    VARCHAR(80),
    price          DECIMAL(10,2) NOT NULL,
    duration       INT           NOT NULL,
    max_group      INT           NOT NULL DEFAULT 20,
    available_from DATE          NOT NULL,
    available_to   DATE          NOT NULL,
    image          VARCHAR(255)  NOT NULL,
    featured       BOOLEAN       NOT NULL DEFAULT FALSE,
    active         BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pkg_agency FOREIGN KEY (agency_id) REFERENCES users(user_id),
    INDEX idx_pkg_active (active, featured)
);

CREATE TABLE IF NOT EXISTS bookings (
    booking_id       INT AUTO_INCREMENT PRIMARY KEY,
    user_id          INT NOT NULL,
    package_id       INT NOT NULL,
    travel_date      DATE NOT NULL,
    travelers        INT NOT NULL,
    total_amount     DECIMAL(12,2) NOT NULL,
    contact_phone    VARCHAR(20) NOT NULL,
    special_requests VARCHAR(500),
    status           VARCHAR(12) NOT NULL DEFAULT 'PENDING',
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_status CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED')),
    CONSTRAINT fk_bk_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_bk_pkg  FOREIGN KEY (package_id) REFERENCES packages(package_id),
    INDEX idx_bk_user (user_id),
    INDEX idx_bk_pkg (package_id)
);

CREATE TABLE IF NOT EXISTS reviews (
    review_id  INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT NOT NULL,
    package_id INT NOT NULL,
    rating     INT NOT NULL,
    comment    VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT uq_review UNIQUE (user_id, package_id),
    CONSTRAINT fk_rv_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_rv_pkg  FOREIGN KEY (package_id) REFERENCES packages(package_id),
    INDEX idx_rv_pkg (package_id)
);

CREATE TABLE IF NOT EXISTS inquiries (
    inquiry_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name  VARCHAR(120) NOT NULL,
    email      VARCHAR(160) NOT NULL,
    message    VARCHAR(2000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

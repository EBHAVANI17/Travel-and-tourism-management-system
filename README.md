# Travvy — Travel & Tourism Management System

Travvy is a full-stack travel marketplace for India. **Travellers** discover, compare and book verified tour packages. **Travel agencies** list trips and manage bookings. **Admins** run the platform.

![Travvy landing page](docs/screenshots/landing.png)

## Features

**For travellers**
- Animated landing page with destination search, trending trips, testimonials and FAQ
- Package search with filters (destination, style, budget, days) and sorting
- Package pages with a day-by-day itinerary, what's included and not included, best season, local tips and verified reviews
- Booking with travel date, group size, a live total and special requests, then an instant reference and a printable confirmation
- **My trips**: view all bookings and cancel online before the travel date
- Ratings and reviews (only from travellers who booked)
- Traveller guide: packing checklist, documents, safety, seasons, etiquette

**For agencies**
- Partner sign-up
- Console with revenue, pending requests and traveller KPIs
- Create, edit, hide and publish packages
- Confirm, complete or cancel bookings with full traveller contact details

**For admins**
- Manage every package and booking, and feature packages on the home page

**Production basics**
- bcrypt passwords, CSRF protection, strict CSP and security headers, session-fixation protection, login throttling, per-user access checks
- No credentials in code: everything is configured with environment variables
- Docker and docker-compose, GitHub Actions CI, unit and integration tests

## Tech stack

Java 17 · Jakarta Servlets and JSP (JSTL) · Tomcat 10.1 · MySQL 8 · HikariCP · jBCrypt · Maven · Docker

```
tourism/
  src/main/java/com/travvy/
    config/   DB pool, env config, startup (schema init, first admin)
    model/    User, TourPackage, Booking, Review
    dao/      JDBC data access (prepared statements only)
    web/      Servlets + SecurityFilter
    util/     Validation, login throttle
  src/main/resources/db/   01-schema.sql, 02-seed.sql (demo data)
  src/main/webapp/
    WEB-INF/views/         JSP pages + partials
    assets/css|js|img      design system, motion, logo
    images/                destination photos
docs/
  PLANNING.md   requirements by user type, scope, architecture, roadmap
  DESIGN.md     design system and landing-page spec (Figma-ready)
```

## Run it

### Option A: Docker (recommended)

```bash
cp .env.example .env        # then set real passwords
docker compose up --build
```

Open http://localhost:8080.

### Option B: quick local demo (no MySQL needed)

Uses an in-memory H2 database with demo data:

```bash
cd tourism
DB_URL='jdbc:h2:mem:travvy;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE' \
DB_USER=sa DB_INIT=true DB_SEED=true mvn jetty:run
```

### Option C: your own Tomcat 10.1 + MySQL

```bash
mysql -u root -p -e "CREATE DATABASE travel_management"
mysql -u root -p travel_management < tourism/src/main/resources/db/01-schema.sql
mysql -u root -p travel_management < tourism/src/main/resources/db/02-seed.sql   # optional demo data
cd tourism && mvn package          # builds target/travvy.war
```

Deploy `travvy.war` to Tomcat and set the environment variables below.

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/travel_management?...` | JDBC URL |
| `DB_USER` / `DB_PASSWORD` | `travvy` / empty | Database login |
| `DB_INIT` | `false` | Create missing tables on startup |
| `DB_SEED` | `false` | Load demo data into an empty database |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | – | Create the first admin on startup |
| `DB_POOL_SIZE` | `10` | Connection pool size |

### Demo accounts (seed data only, password `Demo@1234`)

| Role | Login |
|---|---|
| Traveller | `asha` |
| Agency | `coastal` |
| Admin | `admin` |

Never load the seed file into production.

## Tests

```bash
cd tourism && mvn verify
```

## Screenshots

| Package page | Mobile |
|---|---|
| ![Package detail](docs/screenshots/detail.png) | ![Mobile landing](docs/screenshots/landing-mobile.png) |

# Travvy: Worldwide Travel & Tourism Platform

Travvy helps **travellers** discover, compare and book verified trips, and get support before and during them. It helps **travel agencies, hotels, homestays and vehicle-rental shops** reach travellers directly.

![Travvy home page](docs/screenshots/hero.jpg)

> **Status: all 10 phases are complete**: foundation and redesign, Explore nearby, vehicle rentals, hotels and homestays, online payments with email and SMS updates, and launch hardening (HTTPS deploy, backups, monitoring, load tests, legal pages, privacy controls), any city in the world, prices in the traveller's currency with bookings on each place's local time, partner payouts, and a worldwide list of travel agencies that travellers can search by route and write to. See [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Features

**Travellers**
- Landing page: destination search, live stats, trip carousel, how it works, testimonials, FAQ and a contact form
- Search with filters (keyword, style, budget, days) and sorting
- Trip pages: day-by-day itinerary, what's included and not included, best season, local tips, verified reviews
- Booking: date, group size and live total, then an instant reference and a printable confirmation
- **My trips**: the next trip up front with a countdown, then every trip, stay and ride by month, with status and payment; cancel online before the travel date
- **Account**: change your name and phone, download your data, sign out other devices, delete the account
- **Online payment** (Razorpay: UPI, cards, netbanking) for packages, stays and rentals, or pay the partner directly. If a paid booking is cancelled, by the traveller or the partner, the refund starts automatically
- **Email and SMS updates**: request received, confirmed, cancelled, payment receipt and refund, with partners told about new requests by email and SMS
- **Prices in your currency**: pick one in the header to see about what everything costs. You are always charged in rupees, and totals always show the rupee amount
- **Local time everywhere**: pick-up times, check-in dates and cancellation limits follow the clock at the shop or hotel, wherever you book from
- Reviews and star ratings, only from people who booked
- Traveller guide: packing checklist (saved on the device), documents, safety, seasons, etiquette
- **Explore nearby, anywhere in the world**: use your location or type any of 23,000 cities to see sights, places of worship, malls, food, parks, markets, transport and hospitals around you on a map and in a list, with:
  - road distance and travel time
  - the best way to go (walk, metro, tuk-tuk, cab; car, train or flight for long journeys), with a rough fare in local money for about 50 countries. Elsewhere it shows times only
  - one-tap directions in Google Maps
  - opening hours, entry fees, local tips and what else is close by
  - live places from OpenStreetMap, looked up the first time someone visits an area
  - your position rounded to ~100 m and never stored with a name or account
- **Getting there**: every trip page shows how to reach it from where you are
- **Vehicle rentals**: find scooters, motorbikes, self-drive cars and cars with a driver at local shops near you, with:
  - the exact price for your pick-up and return times (hourly, capped at the day rate) and the refundable deposit
  - live availability, and how many vehicles your group needs
  - nothing charged when you book: pay at pick-up or online, and cancel for free until then (the deposit is always paid at the shop)
  - a licence check before booking, and directions to the shop
  - Verified badges on shops that Travvy has checked
- **Hotels and homestays**: find hotels, homestays, hostels and resorts near you or near a landmark, with:
  - the full price for your dates (taxes included, Friday and Saturday nights at the weekend rate) and the rooms still free
  - how many rooms your group needs, star rating, amenities, house rules and check-in/out times
  - nothing charged when you book: pay at check-in or online, and cancel for free until the day before
  - "Stay nearby" on every place page, linking to stays within 3 km

**Agencies**
- Partner sign-up, plus a console with confirmed revenue, pending requests and traveller numbers
- Create, edit, hide and publish packages
- Confirm, complete or cancel bookings, with the traveller's contact details and requests

**Rental shops**
- Sign up as a rental business, add shops on the map and list vehicles with prices, deposit, minimum hours and units
- Confirm or decline requests, mark rentals returned, and see upcoming pick-ups and earnings
- Changing a shop's name or location sends it back for verification

**Hotels and homestays**
- Sign up as a hotel partner, add properties on the map and list room types with nightly and weekend prices, guests per room, breakfast and how many rooms you have
- Confirm or decline requests, mark stays checked out, and see arrivals in the next 7 days and earnings
- Changing a property's name, location or star rating sends it back for verification

**Admins**
- Manage every package and booking, and choose which trips are featured on the home page
- Explore console: add, edit, hide and show places, and edit the fare rules behind every travel estimate (no code change needed)
- Verify rental shops, hotels and homestays
- Operations: email/SMS/payment setup at a glance, failed messages with Retry, refunds waiting, and "Refunded by hand"

### Privacy and trust

- Privacy policy, terms, cancellation and refund policy, and a contact page with a grievance officer (written for India's DPDP Act 2023; have a lawyer review them)
- **Your account**: download all your data as JSON, sign out of every other device, or delete your account (bookings stay for partners' records, without your name, phone or email)
- Save trips and stays with the heart; the list stays on the device and needs no account
- Installable as an app (PWA) with an offline page; sitemap, share cards and search-friendly pages

## Architecture

```
Browser ──► Next.js 14 (web, :3000) ──/api──► Spring Boot 3 API (:8081) ──► PostgreSQL 16
            SSR pages, React, Tailwind,        REST + JSON, JWT cookie,       Flyway migrations
            Framer Motion                      role-based access
```

The web server proxies `/api` to the backend, so the browser sees one site. That keeps the session cookie first-party and httpOnly.

| Layer | Tech |
|---|---|
| Web | Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion, lucide icons, Inter and DM Serif Display |
| API | Java 21, Spring Boot 3.3 (Web, Security, Data JPA, Validation, Actuator), jjwt |
| Data | PostgreSQL 16, Flyway (schema and curated places in `db/migration`, optional demo data in `db/demo`) |
| Maps | Leaflet with any XYZ tile server; directions via Google Maps links |
| Ops | Docker / docker-compose, GitHub Actions CI, health and readiness probes |

```
backend/   Spring Boot API
  src/main/java/com/travvy/
    domain/    entities (User, TourPackage, Booking, Review, Inquiry, Place, FareRule)
    explore/   Explore nearby: geo search, travel advisor (ways to go, time, fare), admin curation
    rental/    Vehicle rentals: shop search, pricing, availability-safe booking, partner console, verification
    stay/      Hotels and homestays: nearby search, nightly pricing, per-night availability, booking, partner console, verification
    payment/   Online payments: Razorpay and demo gateways, signature checks, webhook, automatic refunds
    agency/    Travel agencies: search by route, public page, messages with travellers
    payout/    Partner payouts: what each partner is owed, encrypted bank details, payouts and statements
    notify/    Email and SMS: outbox, background sender with retries, SMTP and Twilio
    repo/      Spring Data repositories
    service/   business rules (auth, catalogue, bookings, partner console)
    security/  JWT cookie, origin check, login throttle, security config
    web/       REST controllers, DTOs, error handling
  src/test/    end-to-end API test against PostgreSQL
frontend/  Next.js app
  src/app/          pages (/, /packages, /packages/[id], /explore, /explore/[id], /rentals, /rentals/shops/[id], /stays, /stays/hotels/[id], /agencies, /agencies/[id], /messages, /trips, /partner, /partner/agency, /rental-partner, /hotel-partner, /payouts, /admin, /guide, /login, /register)
  src/components/   design-system components and landing sections
docs/      SYSTEM_DESIGN.md (goal, roadmap, geolocation design), DESIGN.md (design system), PLANNING.md
```

## Security

- BCrypt (cost 12) passwords; signed JWT in an **httpOnly, SameSite=Lax** cookie (`Secure` in production)
- CSRF defence: state-changing requests must be JSON from an allowed origin
- Role checks on every partner and admin route; ownership checks on bookings and packages (other people's records return 404)
- Login throttling plus per-IP rate limits (sign-in, contact form, changes, reads); input validation on every request; image links limited to trusted hosts
- Sessions end on "sign out everywhere" and on account deletion; every request carries an id that appears in error messages and logs
- Strict security headers (CSP, frame denial, nosniff, referrer policy, permissions policy)
- No secrets in code: everything is set through environment variables

## Run it

### Docker (recommended)

```bash
cp .env.example .env      # set DB_PASSWORD and JWT_SECRET
docker compose up --build
```

Open http://localhost:3000. With `SPRING_PROFILES_ACTIVE=demo`, sample trips and these accounts are loaded (password `Demo@1234`):

| User | Role |
|---|---|
| `asha` | Traveller |
| `coastal` | Agency (Coastal Trails Co) |
| `wheels` | Rental shop (Namma Wheels Rentals, 3 shops near Yeshwanthpur, Malleshwaram and Majestic) |
| `stays` | Hotel partner (Sampige Stays: a hotel at Yeshwanthpur, a homestay in Malleshwaram and a hostel near Majestic) |
| `admin` | Admin |

The demo agencies, rental shops and hotels (and their phone numbers) are fictional sample data, not real businesses.

For production use `docker-compose.prod.yml` (HTTPS with Caddy, daily backups, optional Prometheus): follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), which has the full launch checklist.

### Local development

Requires Java 21, Maven, Node 20 and PostgreSQL 16.

```bash
# database
createuser -P travvy                 # choose a password
createdb -O travvy travvy

# API on :8081
cd backend
DB_PASSWORD=... JWT_SECRET=$(openssl rand -base64 48) COOKIE_SECURE=false \
SPRING_PROFILES_ACTIVE=demo mvn spring-boot:run

# web on :3000
cd frontend
npm install
npm run dev
```

### Tests

```bash
createdb -O travvy travvy_test          # tests use travvy/travvy-dev by default (TEST_DB_URL, TEST_DB_USER, TEST_DB_PASSWORD)
cd backend && mvn verify                # API flows (auth, bookings, access control, partner console, explore, admin, rentals, stays, payments, refunds, payouts and messages) + travel-advisor, rental-pricing, stay-pricing and signature unit tests
cd frontend && npm run lint && npx tsc --noEmit && npm run build
cd e2e && ./run-all.sh                  # browser tests against the running demo stack, see e2e/README.md
k6 run loadtest/browse.js               # load test (staging only), results in docs/DEPLOYMENT.md
```

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` / `DB_USER` / `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/travvy` / `travvy` / none | Database |
| `JWT_SECRET` | none (random per start) | Session signing key; 32+ characters, required in production |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | Origins allowed to make changes (comma-separated) |
| `COOKIE_SECURE` | `true` | Send the session cookie only over HTTPS |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | none | Create the first admin on startup |
| `SPRING_PROFILES_ACTIVE=demo` | off | Load demo data |
| `API_URL` (web) | `http://localhost:8081` | Where the web server sends `/api`; fixed at build time |
| `NEXT_PUBLIC_TILE_URL` / `NEXT_PUBLIC_TILE_ATTRIBUTION` (web; `MAP_TILE_URL` in compose) | OpenStreetMap | Map tile server; use a provider or self-hosted tiles in production |
| `PUBLIC_URL` | `http://localhost:3000` | Site address used in links inside emails |
| `PAYMENT_PROVIDER` | `none` (`demo` with the demo profile) | `none`: pay partners directly; `demo`: test checkout, no money moves; `razorpay`: live or test Razorpay |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | none | Razorpay API keys; required for `razorpay` |
| `RAZORPAY_WEBHOOK_SECRET` | none | Secret of the webhook pointing at `/api/payments/webhook` (events `payment.captured`, `order.paid`, `payment.failed`). Without it the webhook is off and payments are confirmed only from the browser |
| `COMMISSION_PERCENT` | `0` (`10` with the demo profile) | Travvy's fee on online payments, 0 to 50. Fixed for each booking when it is paid, so a change affects new payments only |
| `PAYOUT_HOLD_DAYS` | `2` | Days between the end of a booking and its money being due to the partner |
| `PAYOUT_DETAILS_KEY` | the `JWT_SECRET` | Secret that encrypts partners' bank details. Set it once and keep it: if it changes, partners have to enter their details again |
| `SPRING_MAIL_HOST` / `_PORT` / `_USERNAME` / `_PASSWORD` | none / 587 | SMTP server for email. Without a host, emails are written to the log |
| `MAIL_FROM` | the SMTP username | Sender address, e.g. `Travvy <bookings@example.com>` |
| `LIVE_PLACES_URL` | public Overpass server | Where live places come from. Empty turns them off. Use your own or a paid Overpass server for real traffic |
| `ROUTING_URL` | OpenStreetMap Germany's public OSRM server | Street routes and turns. `PROFILE` becomes `car`, `bike` or `foot`. Empty turns them off. Run your own OSRM server or use a paid one for real traffic |
| `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_HOSTS`, `NEXT_PUBLIC_TERRAIN_URL` (web, at build time; `MAP_STYLE_URL`, `MAP_HOSTS`, `MAP_TERRAIN_URL` in compose) | OpenFreeMap and AWS Terrain Tiles | The 3D map. Any MapLibre style; list extra hosts it loads from; `off` for flat ground |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` (web, at build time; `GOOGLE_MAPS_KEY` in compose) | none | Google's photographic 3D map on the directions page. Google may charge for it; see docs/DEPLOYMENT.md |
| `FX_URL` | Frankfurter (European Central Bank rates) | Daily exchange rates for showing prices in other currencies. Must answer `{"base":"INR","date":"…","rates":{…}}`. Empty shows rupees only |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM` | none | SMS through Twilio. Without them, SMS are written to the log. Indian numbers need DLT-registered sender and templates |
| `WORKERS_ENABLED` | `true` | Background senders for email, SMS and refunds. Safe to run on several servers at once |
| `RATE_LIMIT_ENABLED` | `true` | Per-IP request limits. Needs a proxy that sets the real client address (Caddy in production) |
| `MANAGEMENT_PORT` | `9091` | Health checks and Prometheus metrics (`/actuator/health`, `/actuator/prometheus`); keep it private |
| `DOMAIN` / `ACME_EMAIL` | none | Production: site domain and Let's Encrypt contact (`docker-compose.prod.yml`) |
| `BACKUP_PATH` / `BACKUP_KEEP_DAYS` | `./backups` / `14` | Production: where daily database backups go and how long to keep them |
| `LEGAL_NAME`, `LEGAL_ADDRESS`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `GRIEVANCE_OFFICER`, `GRIEVANCE_EMAIL` (compose; `NEXT_PUBLIC_*` in the web build) | placeholders | Company details on the legal and contact pages; built into the web app |

### Payments in production

1. In the Razorpay Dashboard, switch on **automatic capture** (Account & Settings > Payment capture) so payments are captured as soon as they're made.
2. Create API keys (test mode first) and set `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Add a webhook to `https://<your-site>/api/payments/webhook` with the events above and set `RAZORPAY_WEBHOOK_SECRET`. The webhook confirms payments even if the traveller closes the browser straight after paying.
4. Test a booking with Razorpay's test UPI ID or test cards, cancel it, and check the refund in the Dashboard. Then switch to live keys.

The amount always comes from the booking on the server, every payment is checked against Razorpay's signature, and a booking can only be paid once. Card and UPI details never reach Travvy.

### Paying your partners

Money paid online lands in your Razorpay account. **Admin > Payouts** shows what you owe each partner, less your fee, once they've marked the booking completed and it ended `PAYOUT_HOLD_DAYS` ago.

1. The partner adds a UPI ID or bank account (India or abroad) on their **Payouts** page. It is stored encrypted.
2. You press **Create payout**, look up the bank details, and send the money from your own bank.
3. You enter the bank's reference. The partner gets an email and a statement.

Travvy keeps the accounts; it does not move the money itself. You can hold back a single booking while you look into a complaint. Razorpay's own charges, GST on your fee and any tax you must deduct are not worked out here, so agree those with your accountant.

## Screenshots

| My trips | A booking | Partner payouts |
|---|---|---|
| ![](docs/screenshots/trips.jpg) | ![](docs/screenshots/confirmation.jpg) | ![](docs/screenshots/payouts.jpg) |

| Explore nearby | How to get there | Admin fare rules |
|---|---|---|
| ![](docs/screenshots/explore.jpg) | ![](docs/screenshots/explore-place.jpg) | ![](docs/screenshots/admin-fares.jpg) |

| Rentals near you | Book a vehicle | Rental console |
|---|---|---|
| ![](docs/screenshots/rentals.jpg) | ![](docs/screenshots/rental-shop.jpg) | ![](docs/screenshots/rental-partner.jpg) |

| Stays near you | Choose a room | Hotel console |
|---|---|---|
| ![](docs/screenshots/stays.jpg) | ![](docs/screenshots/stay-hotel.jpg) | ![](docs/screenshots/hotel-partner.jpg) |

| Pay online (demo checkout) | Paid booking | Partner sees it's paid |
|---|---|---|
| ![](docs/screenshots/payment-checkout.jpg) | ![](docs/screenshots/payment-paid.jpg) | ![](docs/screenshots/payment-console.jpg) |

| Search | Trip page | Partner console |
|---|---|---|
| ![](docs/screenshots/search.jpg) | ![](docs/screenshots/package.jpg) | ![](docs/screenshots/partner.jpg) |

Home page: [docs/screenshots/landing.jpg](docs/screenshots/landing.jpg) · Mobile: [docs/screenshots/mobile.jpg](docs/screenshots/mobile.jpg)

## Roadmap

1. ✅ Foundation: new stack, redesign, every v1 feature ported
2. ✅ Explore nearby: places around the traveller with distance, time, the best way to go, estimated fares and directions
3. ✅ Getting around: rental shops, live availability and pricing, vehicle booking, partner console and verification
4. ✅ Hotels and homestays: properties and rooms, nearby search with prices for your dates, per-night availability, booking, hotel console and verification
5. ✅ Online payments (Razorpay) with automatic refunds, and email/SMS updates for travellers and partners
6. ✅ Launch hardening: HTTPS deploy, backups and restore drill, metrics and alerts, rate limits, load tests, legal pages, account privacy, PWA
7. ✅ Worldwide: any city as a starting point, live OpenStreetMap places, local fares, trips and stays on five continents
8. ✅ Local money and local time: prices shown in the traveller's currency, rentals and stays on the clock of the place, rental shops abroad
9. ✅ Partner payouts: your fee, what each partner is owed, encrypted bank details, payouts with statements; redesigned traveller pages
10. ✅ Agencies: search by where a trip starts and goes, address and contact details, messages inside Travvy, a badge only after an admin check
10. ✅ Directions: street routes on a 3D map, turn by turn, with live guidance; real hotels and restaurants worldwide
11. ✅ Phone app for Android and iPhone, on the free map: see [mobile/README.md](mobile/README.md)

Next: charging in other currencies (everything is charged in ₹ today).

Photos: [Unsplash](https://unsplash.com) (free licence). Places: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). City list: [GeoNames](https://www.geonames.org) (CC BY 4.0).

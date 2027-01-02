# Travvy — System Design (v2: Trip Planner + On-Trip Companion)

Status: **proposal for review, not yet built.**

## 1. Main goal

> **Travvy helps a traveller from "where should I go?" to "I'm here, what's around me, and how do I get there?"
> It also gives the local businesses that serve travellers (agencies, hotels, vehicle rentals) a direct way to reach them.**

Travvy has to work at three moments of a trip:

| Moment | What the traveller asks | What Travvy gives |
|---|---|---|
| **Before** (planning) | Where should I go, and what will it cost? | Packages, itineraries, all-in prices, reviews, best season, guide |
| **Booking** | Can I book a trip, a hotel and a ride in one place? | Package booking, hotel booking, vehicle rental, one "My trips" page |
| **During** (on the ground) | What's near me? How far is it? How do I get there? | **Explore nearby**: map, distance, travel time, best way to go, directions, rentals |

The v1 app (live on the branch) covers the first two moments for tour packages. v2 adds the third moment and brings hotels and vehicles in as partners.

## 2. Example: a traveller near Soap Factory, Bengaluru

Asha is near **Sandal Soap Factory metro station** (Yeshwanthpur / Rajajinagar, Bengaluru). She opens Travvy and taps **Explore nearby**.

1. The browser asks permission to use her location. She allows it (or types "Soap Factory" instead).
2. Travvy shows a map with her position and pins around her, grouped by type:
   - **Temples**: ISKCON Temple (Rajajinagar), Mahalakshmi Temple (Mahalakshmi Layout)
   - **Malls**: Orion Mall (Brigade Gateway), Lulu Mall (Rajajinagar)
   - **Transport**: Yeshwanthpur railway station, nearby metro stations
   - **Food, hotels, hospitals, ATMs**: ranked by distance and rating
3. Each card shows the **distance** and **travel time** (by road, not a straight line), opening hours, entry fee and rating.
4. Each card suggests **how to get there**:
   - Short distance: *walk*
   - Medium: *auto / bike taxi*, or *metro* if both ends are near a station
   - Longer or with a group: *cab*, or **rent a scooter or car** from partners nearby
   - Every fare is shown as an **estimate**, using fare tables the admin keeps up to date
5. **Directions** opens turn-by-turn navigation (Google Maps or the device's map app).
6. **Rent a vehicle** lists nearby rental partners with per-hour and per-day prices, and she can book.
7. **Stay nearby** lists partner hotels near the place, with prices and a booking button.

All distances and times are calculated live from coordinates, never typed in by hand.

## 3. How hotels and other local businesses benefit

| Partner | What they get |
|---|---|
| **Hotels / homestays** | Shown to travellers *who are close by or are visiting a nearby place*, with direct booking requests and lower fees than big booking sites |
| **Vehicle rentals** (bike, scooter, car, cab with driver) | Shown with distance from the traveller; online booking with a pickup time and ID check |
| **Travel agencies** | Packages plus local day-trips ("Bengaluru temple trail, half day") |
| **Restaurants and attractions** (later) | Featured listings and offers in Explore nearby |

Every partner gets the same partner console (v1 already has one for agencies), extended with a listing type.

## 4. Modules

```mermaid
flowchart LR
  subgraph Clients
    W[Web app - responsive, PWA]
    M[Phone app: Android and iPhone]
  end
  W & M --> GW[API]
  GW --> ID[Identity and roles]
  GW --> CAT[Packages catalog]
  GW --> GEO[Places and geo search]
  GW --> HOT[Hotels and rooms]
  GW --> MOB[Mobility: rentals and fare estimates]
  GW --> BK[Bookings]
  GW --> PAY[Payments]
  GW --> REV[Reviews]
  GW --> NOT[Notifications]
  GEO --> ROUTE[(Routing service)]
  GEO --> OSM[(OpenStreetMap data import)]
  PAY --> RZP[(Payment gateway)]
  NOT --> MSG[(Email / SMS / WhatsApp)]
  ID & CAT & GEO & HOT & MOB & BK & REV --> DB[(Database with spatial index)]
  GEO & CAT --> CACHE[(Cache)]
```

| Module | Responsibility |
|---|---|
| Identity | Traveller, agency, hotel, rental partner and admin accounts; login; roles |
| Catalog | Tour packages (exists in v1) |
| **Places & geo** | Points of interest with coordinates and categories; "nearby" search; distance and time |
| **Hotels** | Properties, room types, prices, availability, booking requests |
| **Mobility** | Rental vehicles, partner locations, fare tables, "best way to get there" rules |
| Bookings | One booking record type covering package, hotel and vehicle |
| Payments | Online payment, refunds on cancellation |
| Reviews | Verified reviews for packages, hotels, rentals and places |
| Notifications | Booking received, confirmed, reminder, cancelled |
| Partner console | Listings, bookings, revenue (v1 agency console, generalised) |
| Admin | Approve partners, curate places, edit fare tables, feature listings |

## 5. How "Explore nearby" works

> **Built in phase 2.** What shipped, and where it differs from the plan below:
> * **Location:** browser geolocation, or one of the admin's "start points" (metro stations, malls, landmarks). Coordinates are rounded to ~100 m in the browser, sent only as query parameters, and never stored or logged. The chosen start stays in the tab (sessionStorage).
> * **Data:** 36 curated Bengaluru places around Rajajinagar / Yeshwanthpur / Malleshwaram plus city highlights (`V3__bengaluru_places.sql`), editable in the admin console. Coordinates are approximate and should be checked once against a map.
> * **Search:** plain PostgreSQL. A box filter on an indexed `(lat, lng)` pair, then exact haversine distance in the API. This is fast at city scale and needs no extension. Move to PostGIS (`geography` + GiST) once there are hundreds of thousands of places.
> * **Road distance and time:** estimated (straight line × 1.25–1.4 detour factor, average speed per mode) instead of a routing engine. Google Maps directions give the exact route.
> * **Ways to go:** walk, Namma Metro (when both ends are within 1 km of a station), auto, app cab, and a self-drive scooter for the day. Bike taxis are left out because of their uncertain legal status in Karnataka. Rules and fares live in `fare_rules`, which admins edit.
> * **Maps:** Leaflet. The tile server is set with `MAP_TILE_URL` (default: OpenStreetMap's public tiles, which suit light use only).
> * **API:** `GET /api/explore/meta`, `GET /api/explore/nearby?lat&lng&radiusKm&category&q&people`, `GET /api/explore/places/{id}?lat&lng&people`; admin: `/api/admin/places`, `/api/admin/fares`.

> **Worldwide since phase 7:**
> * **Any starting point:** 23,338 cities (GeoNames) held in memory, plus our own landmarks. `GET /api/explore/search?q=`.
> * **Live places:** the first visit to a ~5 km square asks OpenStreetMap's Overpass service for its best-known places and keeps them for 30 days (`place_squares`, `places.source = 'OSM'`). Only the centre of the square is sent. Areas with enough curated places are not looked up. Failures are remembered for a while and shown to the visitor; a ceiling limits how often we call the shared service.
> * **Local fares:** rough prices for about 50 countries in their own currency (`WorldFares`). Bengaluru keeps its admin-edited rules. Other countries show times without a price.
> * **Long journeys:** `GET /api/explore/route` suggests car, train or flight above 120 km, with times only.

### 5.1 Getting the traveller's location
* **Browser Geolocation API**, only after the user allows it. This needs HTTPS.
* Fallback: search a place or area ("Soap Factory", "Rajajinagar"), turned into coordinates by **geocoding**.
* **Privacy:** location is sent only with the search request and **is not stored** unless the user saves a trip.

### 5.2 Places data
* `places` table: name, category, latitude, longitude, address, opening hours, entry fee, photos, rating, source.
* **Sources:**
  1. **OpenStreetMap** (free, open licence): an importer pulls temples, malls, restaurants, hotels, stations and hospitals for each city we launch in.
  2. **Admin curation**: fix names, add photos, timings and tips, and mark "Travvy picks".
  3. **Partners**: hotels and rentals add their own exact location when they list.
* Google Places is the paid alternative. Its terms limit storing data, so it suits live lookups only.

### 5.3 Nearby search
1. **Fast filter in the database**: a spatial index finds places within a radius (for example 5 km) of the point, sorted by straight-line distance.
2. **Real road distance and time**: the top results are sent to a **routing engine** in one "matrix" request for driving and walking times. Results are cached per area.

```sql
-- MySQL 8 example (location is POINT SRID 4326 with a SPATIAL INDEX)
SELECT place_id, name, category,
       ST_Distance_Sphere(location, ST_SRID(POINT(:lng, :lat), 4326)) AS metres
FROM places
WHERE category IN (:categories)
  AND MBRContains(:boundingBox, location)          -- uses the spatial index
HAVING metres <= :radius
ORDER BY metres
LIMIT 30;
```

API: `GET /api/places/nearby?lat=..&lng=..&radius=5000&category=temple,mall`
returns each place with `distanceKm`, `walkMin`, `driveMin` and `suggestedModes[]`.

### 5.4 "How do I get there?" rules
A small, configurable rule set (admins edit the thresholds and fares, no code changes needed):

| Condition | Suggestion |
|---|---|
| Short walk (under about 1.5 km, admin setting) | Walk |
| Both ends near a metro station | Metro, with the station names |
| Short to medium distance, 1–2 people | Auto / bike taxi (estimated fare) |
| Group of 3+ or longer trips | Cab (estimated fare) |
| Several stops in one day | Rent a scooter or car for the day (partner prices) |

Fares are **estimates** from a city fare table (base fare, per-km rate, night charge), clearly marked "approximate".

### 5.5 Directions
* v2 starts with **deep links**: "Directions" opens Google Maps or Apple Maps with the destination already filled in. This is free and reliable, and the phone does the navigation.
* Inside the app the map shows the route line from the routing engine.

### 5.6 Maps
* **Leaflet** or **MapLibre** with OpenStreetMap tiles, a commercial tile host, or self-hosted tiles. Pins are grouped and coloured by category.

## 5b. How vehicle rentals work (built in phase 3)

* **Partners:** a new `RENTAL` role. A rental business registers, adds shops (with an exact map position) and lists vehicles: type (scooter, motorbike, self-drive car, car with driver), seats, price per hour and per day, deposit, minimum hours, licence requirement, what's included and how many units it has. A Travvy admin marks shops verified; changing a shop's name or location removes the badge until it is checked again.
* **Search:** `GET /api/rentals/nearby?lat&lng&radiusKm&type&start&end` finds shops in the same box-plus-haversine way as places, and for the chosen times returns each vehicle's price and free units. The UI also works out how many vehicles a group needs.
* **Pricing:** time is billed in whole hours. Each full 24 hours costs the day rate; leftover hours cost the hourly rate, capped at one more day. Vehicles without an hourly rate round up to whole days. All in `RentalPricing`, unit-tested.
* **Availability and double booking:** a booking locks the vehicle row (`SELECT ... FOR UPDATE`), counts units held by pending and confirmed bookings that overlap the period, and only then saves. Two travellers can't take the last scooter at the same moment.
* **Booking rules:** pick-up at least 30 minutes ahead and at most 6 months ahead, up to 30 days long, licence confirmed when the vehicle needs one. The rent can be paid online (phase 5) or at the shop; the deposit is always paid at the shop. Travellers cancel free until pick-up; partners move bookings forward only (pending → confirmed → returned, or cancelled).
* **Times:** entered and shown as the clock at the shop, whatever the traveller's own time zone, and stored as UTC (see 5e).
* **Explore link-up:** place pages list rental shops near the traveller's start point, and the scooter option in "How to get there" links to rentals.

## 5c. How hotels and homestays work (built in phase 4)

* **Partners:** a new `HOTEL` role. A hotel partner registers, adds properties (hotel, homestay, hostel or resort, with an exact map position, optional star rating, check-in and check-out times, amenities and house rules) and lists room types: beds, guests per room, price per night with taxes, an optional Friday/Saturday price, breakfast, and how many of that room it has. Admins verify properties; changing the name, location or star rating removes the badge until it is checked again.
* **Search:** `GET /api/stays/nearby?lat&lng&radiusKm&kind&guests&checkIn&checkOut` uses the same box-plus-haversine search as places. For the chosen dates every room comes back with the total, the rooms still free and how many rooms the group needs. Place pages show up to three stays within 3 km.
* **Pricing:** each night is priced on its own, so Friday and Saturday nights use the weekend price, then multiplied by the number of rooms (`StayPricing`, unit-tested).
* **Availability and double booking:** a booking locks the room-type row (`SELECT ... FOR UPDATE`), loads pending and confirmed bookings that overlap the dates, and counts the rooms held on the *busiest single night*. Bookings that don't share a night don't add up, and the check-out day is free for the next guest. Only then is the booking saved.
* **Booking rules:** check-in from today (the date at the property) up to a year ahead, 1–30 nights, enough rooms for the guests. Nothing is charged when booking: the guest pays online (phase 5) or at check-in. Travellers cancel free until the day before check-in; partners move bookings forward only (pending → confirmed → checked out, or cancelled).

## 5d. How payments and notifications work (built in phase 5)

```mermaid
sequenceDiagram
  participant T as Traveller (browser)
  participant API as Travvy API
  participant RZ as Razorpay
  T->>API: POST /payments/orders {kind, bookingId}
  API->>API: check owner, booking still open, not paid
  API->>RZ: create order (amount from the booking)
  API-->>T: orderId, amount, key
  T->>RZ: Checkout (UPI / card / netbanking)
  RZ-->>T: paymentId + signature
  T->>API: POST /payments/verify
  API->>API: HMAC-SHA256(orderId|paymentId) = signature? mark PAID
  RZ-->>API: webhook payment.captured (backup if the browser closed)
```

* **One payment table for all bookings:** `payments(booking_kind, booking_id, amount_paise, order_id, payment_id, refund_id, status)`. A partial unique index allows only one open or paid payment per booking, so it can't be paid twice even with two tabs open.
* **Trust nothing from the browser:** the amount comes from the booking on the server. A payment counts only when Razorpay's signature matches (checked in constant time) or Razorpay's own webhook, signed with a separate secret, says so. Settling is idempotent: the browser and the webhook can both arrive.
* **Cancellation and refunds:** when a booking is cancelled (by the traveller, or declined by the partner), an unpaid order is voided and a paid one is queued for a full refund. A payment that arrives for a cancelled booking is refunded too. A background worker sends refunds to Razorpay and retries if it is down.
* **Demo gateway:** with `PAYMENT_PROVIDER=demo`, a built-in test checkout signs payments with a server-only key, and they go through the same verification. Used for demos and automated tests.
* **Notifications outbox:** emails and SMS are written to a `notifications` table in the same transaction as the booking change, so a message is never sent for a change that was rolled back. A worker sends them every 10 seconds (`FOR UPDATE SKIP LOCKED`, so several servers can run it) and retries after 1, 5 and 30 minutes and 2 hours. Email goes through any SMTP service and SMS through Twilio. Without settings they are written to the log, with addresses masked.
* **Who gets what:** travellers get emails for request received, confirmed, cancelled, completed, payment receipt and refund, plus an SMS when confirmed or cancelled. Partners get an email and an SMS for each new request, and an email when a guest cancels or pays online. Consoles and My trips show "Paid online", "Refunding" or "Refunded".

## 5e. How local time and currencies work (built in phase 8)

* **Time zones:** every hotel and rental shop has a `time_zone`, taken from the nearest city in the GeoNames list whenever its position is saved (`WorldCities.zone`). Rows from before phase 8 are filled in at start-up.
* **Rental times** travel as the clock on the shop's wall (`2026-05-01T09:00`, no offset) and the API turns them into an exact moment. Times with an offset still work. Emails, booking pages and the partner console show the shop's time.
* **Stays** use the date at the property for "today": earliest check-in, cancellation limit and account deletion.
* **Hotels and restaurants:** the live lookup also brings hotels, guest houses and restaurants with their contact details. Hotels from OpenStreetMap are shown as "not on Travvy yet", without prices. Only plain `http(s)` website addresses are kept.
* **Directions (`/directions`):** `Directions` asks an OSRM server (`ROUTING_URL`) for the street route and writes the turns. The start is rounded to about 100 m, answers are kept in memory for an hour, and calls are capped at 50 a minute. The page draws the route with MapLibre on 3D buildings and hills. Live guidance runs in the browser: the exact position never leaves it. Without WebGL or the map service, the flat map is shown.
* **Google 3D:** with a browser key set, a button switches the map to Google's photographic 3D city (`Google3D.tsx`), with our route, live guidance and the same controls. It loads on request only, because loads are billed, and falls back to the free map. Links to Google Earth and Street View work without a key.
* **Exchange rates:** `FxRates` reads one daily table (`FX_URL`), keeps the last one in `fx_rates`, and refreshes it in the background at most twice a day. Rates older than 7 days are not used: the picker disappears and prices are in rupees. `GET /api/meta/currencies`. Nothing about the visitor is sent.
* **Display only:** the browser converts and remembers the choice on the device. Prices, bookings, payments and refunds stay in rupees.

## 5f. How partner payouts work (built in phase 9)

* **What is owed:** each payment stores the fee (`commission_bp`) that applied when the traveller paid. A booking's money is due once the partner marked it completed and it ended `PAYOUT_HOLD_DAYS` ago; the state of every payment is worked out by one query in `PayoutService`, never stored twice.
* **Never twice:** `payout_items` has a unique index over live items, so a payment can be in one live payout only. Creating a payout locks the partner and the payments. A payment in a payout can't be refunded by cancelling the booking.
* **Travvy doesn't move money:** an admin creates the payout, sends it from the company's bank, and records the bank's reference. A payout that wasn't sent can be cancelled, and its bookings are due again.
* **Bank details** are encrypted with AES-256-GCM and tied to the partner's id. Changing them needs the password, sends an email, and shows a warning to the admin for 7 days. Partners only see them masked; an admin can open them for a payout that still has to be sent, which is logged. The copy in the payout is deleted once it is closed.

## 5g. Agencies and messages (built in phase 10)

* **Who is listed:** every agency account with a trip, or with its page filled in. `agencies` holds the public page (address, phone, WhatsApp, website, position); the name stays in `users` and trips in `tour_packages`.
* **Search:** `from` matches a trip's `start_from`, or its destination when it has none; `to` matches the destination or trip name. Without `to`, an agency based at `from` also counts.
* **Messages:** one conversation per traveller and agency (`chats`, `chat_messages`). Only those two can read it; anyone else gets "not found", admins included. The email says who wrote and links to Travvy, once per batch of unread messages. A person can write to 20 new agencies a day. Conversations go when the traveller deletes their account, or after 2 quiet years.
* **Verified:** set by an admin under Admin > Agencies. Changing the address removes it until an admin looks again.

## 6. Data model additions

```
places(place_id, name, category, location POINT SRID 4326, address, city, open_hours, entry_fee,
       phone, website, image, rating, source, verified, created_at)  + SPATIAL INDEX(location)

hotels(hotel_id, partner_id -> users, name, location POINT, address, city, star_rating,
       amenities, check_in, check_out, images, active)
rooms(room_id, hotel_id, name, capacity, price_per_night, total_rooms)

rental_shops(shop_id, partner_id -> users, name, location POINT, address, city, open_hours)
vehicles(vehicle_id, shop_id, type [BIKE|SCOOTER|CAR|CAB_WITH_DRIVER], model, seats,
         price_per_hour, price_per_day, deposit, licence_required, available_units)

fare_tables(city, mode [AUTO|BIKE_TAXI|CAB], base_fare, base_km, per_km, night_multiplier, updated_at)

bookings  -> add item_type [PACKAGE|HOTEL|VEHICLE], item_id, start_at, end_at, units
users     -> role adds HOTEL and RENTAL partner types
```

## 7. Tech stack (recommendation)

Two ways forward. **Option B is recommended for a product sold to clients.**

### Option A: extend the current app (faster)
Keep Java servlets + JSP; add JSON endpoints and a Leaflet map page.
* Good for: shipping the nearby feature quickly and reusing all v1 code.
* Limits: server-rendered pages make the app-like map experience and a future mobile app harder; fewer developers know servlets well.

### Option B: production platform (recommended)

| Layer | Choice | Why |
|---|---|---|
| Backend API | **Java 21 + Spring Boot 3** (REST, Spring Security, validation) | Same language as today; industry standard; easy to hire for |
| Database | **PostgreSQL 16 + PostGIS** | The best open-source geo database: radius search, distance, polygons. (MySQL 8 spatial also works if you must stay on MySQL.) |
| DB migrations | Flyway | Versioned, repeatable schema changes |
| Cache | Redis | Nearby results, routing results, sessions, rate limits |
| Frontend | **React + Next.js + TypeScript**, Tailwind CSS, Framer Motion | Fast, SEO-friendly pages; the animations and card layouts in your reference design |
| Maps | MapLibre GL / Leaflet + OpenStreetMap | No per-view fees to start |
| Routing / distance | OpenRouteService API to start; self-hosted **OSRM** later | Road distance, travel times, matrix requests |
| Geocoding | Nominatim (self-hosted) or a paid provider | "Soap Factory" to coordinates |
| Places data | OpenStreetMap importer + admin curation | Free, editable, legal to store |
| Payments | Razorpay (UPI, cards, refunds) | Built for India |
| Notifications | Email (SES / SendGrid), SMS / WhatsApp (MSG91 / Gupshup) | Booking updates |
| Images | S3 or Cloudflare R2 + CDN | Partner uploads, fast photos |
| Auth | Spring Security, JWT for the API, OTP login by phone (later) | Works for web and mobile |
| Mobile | PWA, and a Capacitor app around the same site | One codebase; the app gets new features without a store update |
| DevOps | Docker, GitHub Actions, a cloud host (AWS / GCP / DigitalOcean), HTTPS | Already started in v1 |
| Monitoring | Sentry (errors), Grafana / Prometheus or a cloud dashboard | Know when something breaks |

### Paid services to budget for
Map tiles at scale, routing at scale (or a small server to self-host OSRM), SMS, and payment gateway fees.
Google Maps Platform is optional; it is easy to use but costs more per request.

## 8. Non-functional requirements

* **Performance:** nearby search under 500 ms (spatial index + cache); pages under 2 s on 4G.
* **Availability:** at least 99.5% to start; daily backups.
* **Security:** everything in v1, plus partner verification (KYC documents) and payment security handled by the gateway.
* **Privacy:** location only with consent and not stored by default; personal data deleted on request.
* **Accessibility:** WCAG AA; the map always has a list view as well.
* **Scale path:** one server, then app replicas behind a load balancer, then read replicas, then separate services only if needed.

## 9. Delivery plan

| Phase | Scope |
|---|---|
| 1. Foundation | Spring Boot API + Next.js frontend, auth and roles, port v1 packages and bookings, **restyle to the approved design** |
| 2. Explore nearby ✅ | Places table (curated Bengaluru data; OSM importer later), nearby API, map + list UI, distance, time and fare estimates per mode, directions deep links, admin curation |
| 3. Mobility ✅ | Rental partners, shops and vehicles, live availability and pricing, vehicle booking, admin verification (fare tables and "how to get there" shipped in phase 2) |
| 4. Hotels ✅ | Hotel partners, properties and rooms, nearby stays with prices for the dates, per-night availability, stay booking, admin verification |
| 5. Payments and notifications ✅ | Razorpay checkout, webhook and automatic refunds; email and SMS through an outbox with retries (WhatsApp later) |
| 6. Launch ✅ | Production deploy (Caddy HTTPS, Docker Compose), daily backups and restore drill, Prometheus metrics and alerts, rate limits, request ids, k6 load tests, legal pages, account export and deletion, PWA install. See [DEPLOYMENT.md](DEPLOYMENT.md) |
| 7. Worldwide ✅ | City search, live OpenStreetMap places, local fares, routes between cities, trips and stays abroad |
| 8. Local money and time ✅ | Prices shown in the traveller's currency, rentals and stays on local time, sample rental shops abroad |
| 9. Partner payouts ✅ | Fee per booking, what each partner is owed, encrypted bank details, admin payouts with bank references, statements; My trips, booking and account pages redesigned |
| 10. Agencies ✅ | Agencies worldwide by route, public pages with address and contact, messages, admin check |
| 10. Directions ✅ | Street routes on a 3D map, turn by turn, with live guidance; real hotels and restaurants worldwide |
| 11. Phone app ✅ | Android and iPhone app with its own home screen and tab bar, on the free map. See [mobile/README.md](../mobile/README.md) |

Each phase ends with working, tested software that can be demoed to clients.

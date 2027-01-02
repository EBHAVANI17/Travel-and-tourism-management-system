# Browser tests

Plain Node scripts that drive Chromium through Playwright, against the demo stack. They print `PASS`/`FAIL` per check and end with `ALL OK`.

| Suite | Covers |
|---|---|
| `e2e.js` | Landing, package search, booking, My trips, reviews, agency console, admin |
| `explore.js` | Explore nearby: location, places, travel options and fares, place pages, admin fare rules, mobile |
| `rentals.js` | Vehicle rentals end to end, rental-shop console, verification, mobile |
| `stays.js` | Hotels and homestays end to end, hotel console, verification, mobile |
| `payouts.js` | Partner payouts: bank details, admin payout, statement; My trips tabs and editable account details |
| `payments.js` | Online payment with the demo gateway, refunds, payment status, messages, mobile checkout |
| `design.js` | Home page search tabs, phone search sheet, trip filters, sliding city frames, cursor arc, saved list, review rows, reduced motion |
| `world.js` | City search, live places (it plays OpenStreetMap on port 9099 and the exchange-rate service on 9098), local fares, prices in dollars, a rental on Dubai time, visitor's position, long journeys |
| `directions.js` | 3D map (Google's too, if the web app was built with any `NEXT_PUBLIC_GOOGLE_MAPS_KEY`; it plays the route service on port 9097 and the map tiles), turns, live guidance on a phone, hotels and restaurants from OpenStreetMap, what happens when a service is down |
| `agencies.js` | Agencies by route, their public page, messages both ways, the agency editor and the admin check |
| `app.js` | The phone app: tab bar, app home, next trip, downloads, and the opening screens in `mobile/` |
| `launch.js` | Legal and contact pages, PWA and offline page, account export / delete / sign out everywhere, admin operations |

Run them in order on a **fresh** demo database (some count bookings):

```bash
# API: demo profile, rate limits off (every test shares one IP), log to a file for the message checks
cd backend && SPRING_PROFILES_ACTIVE=demo COOKIE_SECURE=false RATE_LIMIT_ENABLED=false \
  LIVE_PLACES_URL=http://127.0.0.1:9099/ FX_URL=http://127.0.0.1:9098/ ROUTING_URL=http://127.0.0.1:9097/PROFILE/ \
  JWT_SECRET=dev-secret-dev-secret-dev-secret-123456 java -jar target/travvy-api.jar > /tmp/api.log &
# web: production build
cd frontend && npm run build && npm start &
# tests
cd e2e && npm install && npx playwright install chromium && API_LOG=/tmp/api.log ./run-all.sh
```

CI runs the same steps (see `.github/workflows/ci.yml`). Screenshots go to `e2e-output/`.

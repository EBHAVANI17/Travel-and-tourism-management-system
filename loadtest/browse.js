// Load test: travellers browsing and searching, plus signed-in travellers checking prices.
//   k6 run -e BASE=https://staging.example.com loadtest/browse.js
// Run against staging, never production. From one machine, start the API with RATE_LIMIT_ENABLED=false
// (all virtual users share one IP), or the per-IP limits will (correctly) answer 429.
import http from "k6/http";
import { check, group, sleep } from "k6";

const BASE = __ENV.BASE || "http://localhost:3000";
// API calls go to the same site by default; set API_BASE to hit the API directly
const API_BASE = __ENV.API_BASE || BASE;
const PEAK = Number(__ENV.PEAK || 50);
const SPOTS = [
  { lat: 13.0147, lng: 77.5542 }, // Soap Factory / Yeshwanthpur
  { lat: 12.9767, lng: 77.5713 }, // Majestic
  { lat: 13.0035, lng: 77.5709 }, // Malleshwaram
];

export const options = {
  // keep each virtual user signed in across iterations, like a real browser
  noCookiesReset: true,
  scenarios: {
    browse: {
      executor: "ramping-vus", exec: "browse",
      stages: [{ duration: "30s", target: PEAK }, { duration: "2m", target: PEAK }, { duration: "20s", target: 0 }],
    },
    planners: {
      executor: "constant-vus", exec: "plan", vus: Math.max(2, Math.round(PEAK / 10)), duration: "2m30s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{kind:api}": ["p(95)<500"],
    "http_req_duration{kind:page}": ["p(95)<1500"],
    checks: ["rate>0.99"],
  },
};

const page = (path) => http.get(`${BASE}${path}`, { tags: { kind: "page", name: path.split("?")[0] } });
const api = (path, params = {}) => http.get(`${API_BASE}/api${path}`, { ...params, tags: { kind: "api", name: path.split("?")[0] } });
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ok = (r, what) => check(r, { [`${what} 200`]: (x) => x.status === 200 });

export function browse() {
  const s = pick(SPOTS);
  group("home and packages", () => {
    ok(page("/"), "home");
    const list = api("/packages");
    ok(list, "packages");
    const pkgs = list.status === 200 ? list.json() : [];
    if (pkgs.length) ok(api(`/packages/${pick(pkgs).id}`), "package");
  });
  sleep(1);
  group("explore nearby", () => {
    ok(api(`/explore/nearby?lat=${s.lat}&lng=${s.lng}&radiusKm=3&people=2`), "explore");
  });
  sleep(1);
  group("stays and rentals", () => {
    ok(api(`/stays/nearby?lat=${s.lat}&lng=${s.lng}&radiusKm=5&guests=2`), "stays");
    ok(api(`/rentals/nearby?lat=${s.lat}&lng=${s.lng}&radiusKm=5`), "rentals");
  });
  sleep(2);
}

// signed-in traveller pricing a stay for different dates (quotes check availability per night)
export function plan() {
  const jar = http.cookieJar();
  if (!jar.cookiesForURL(API_BASE).travvy_session) {
    const r = http.post(`${API_BASE}/api/auth/login`, JSON.stringify({ login: "asha", password: "Demo@1234" }),
      { headers: { "Content-Type": "application/json", Origin: BASE }, tags: { kind: "auth", name: "/api/auth/login" } });
    check(r, { "login 200": (x) => x.status === 200 });
  }
  const s = pick(SPOTS);
  const near = api(`/stays/nearby?lat=${s.lat}&lng=${s.lng}&radiusKm=5&guests=2`);
  if (near.status !== 200) return;
  const rooms = near.json().hotels.flatMap((h) => h.rooms);
  if (!rooms.length) return;
  const d = new Date(Date.now() + (20 + Math.floor(Math.random() * 120)) * 86400000);
  const iso = (x) => x.toISOString().slice(0, 10);
  const out = new Date(d.getTime() + (1 + Math.floor(Math.random() * 3)) * 86400000);
  ok(api(`/stays/rooms/${pick(rooms).id}/quote?checkIn=${iso(d)}&checkOut=${iso(out)}&rooms=1&guests=2`), "quote");
  ok(api("/stays/bookings"), "my stays");
  sleep(2);
}

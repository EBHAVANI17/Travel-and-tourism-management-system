import type { TravelMode } from "./types";

export type GoMode = "CAR" | "BIKE" | "WALK";
export interface RouteStep { text: string; turn: string; meters: number; lng: number; lat: number; }
export interface StreetRoute { state: "OK" | "OFF" | "TOO_FAR" | "NO_ROUTE" | "UNAVAILABLE"; meters: number; minutes: number; line: [number, number][]; steps: RouteStep[]; }
export type LngLat = { lat: number; lng: number };

/** Our own directions page: the way there in 3D, turn by turn. The start is never put in the address. */
export function goUrl(to: LngLat, name: string, mode?: TravelMode) {
  const m: GoMode = mode === "WALK" ? "WALK" : "CAR";
  return `/directions?${new URLSearchParams({ to: `${to.lat},${to.lng}`, name, by: m.toLowerCase() })}`;
}

/** Google's own 3D model and street photos of a spot. Both open without a key. */
export const googleEarthUrl = (p: LngLat) => `https://earth.google.com/web/@${p.lat},${p.lng},0a,700d,35y,20h,60t,0r`;
export const streetViewUrl = (p: LngLat) => `https://www.google.com/maps/@?${new URLSearchParams({ api: "1", map_action: "pano", viewpoint: `${p.lat},${p.lng}` })}`;

const RAD = Math.PI / 180, EARTH = 6371000;
export function metres(a: LngLat, b: LngLat) {
  const x = (b.lng - a.lng) * RAD * Math.cos(((a.lat + b.lat) / 2) * RAD), y = (b.lat - a.lat) * RAD;
  return Math.sqrt(x * x + y * y) * EARTH;
}
export function bearing(a: LngLat, b: LngLat) {
  const y = (b.lng - a.lng) * Math.cos(((a.lat + b.lat) / 2) * RAD), x = b.lat - a.lat;
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

export interface Progress { off: number; left: number; next: number; toNext: number; heading: number; }

/** Where someone is on a route: how far off it, how far to go, and which step comes next. */
export function progress(route: StreetRoute, me: LngLat): Progress {
  let along = 0, best = Infinity, bestAlong = 0, heading = 0;
  const k = Math.cos(me.lat * RAD);
  for (let i = 1; i < route.line.length; i++) {
    const a = { lng: route.line[i - 1][0], lat: route.line[i - 1][1] }, b = { lng: route.line[i][0], lat: route.line[i][1] };
    const dx = (b.lng - a.lng) * k, dy = b.lat - a.lat, len = metres(a, b), d2 = dx * dx + dy * dy;
    const t = d2 ? Math.max(0, Math.min(1, ((me.lng - a.lng) * k * dx + (me.lat - a.lat) * dy) / d2)) : 0;
    const off = metres(me, { lng: a.lng + (b.lng - a.lng) * t, lat: a.lat + (b.lat - a.lat) * t });
    if (off < best) { best = off; bestAlong = along + len * t; heading = bearing(a, b); }
    along += len;
  }
  const done = along ? (bestAlong / along) * route.meters : 0;
  let at = 0, next = route.steps.length - 1, toNext = Math.max(0, route.meters - done);
  for (let i = 0; i < route.steps.length; i++) {
    if (at > done + 8) { next = i; toNext = at - done; break; }
    at += route.steps[i].meters;
  }
  return { off: best, left: Math.max(0, route.meters - done), next, toNext, heading };
}

export const dist = (m: number) => (m < 1000 ? `${Math.max(0, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`);

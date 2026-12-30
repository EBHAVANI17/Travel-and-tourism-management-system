import { BedDouble, Bike, Building2, Car, CarFront, CarTaxiFront, Footprints, HeartPulse, Landmark, Plane, ShoppingBag, Store, Train, Trees, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { PlaceCategory, TravelMode, TravelOption } from "./types";
import { inr } from "./format";

/** Local travel prices are in local money; everything Travvy sells is in rupees. */
const money = (v: number, currency: string) => (currency === "INR" ? inr(v)
  : new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(v));

export const CATEGORY: Record<PlaceCategory, { label: string; plural: string; icon: LucideIcon; color: string; emoji: string }> = {
  STAY:    { label: "Hotel",      plural: "Hotels",      icon: BedDouble,       color: "#8A5A83", emoji: "🛏️" },
  TEMPLE:  { label: "Place of worship", plural: "Worship",     icon: Landmark,        color: "#C9783A", emoji: "🛕" },
  MALL:    { label: "Mall",       plural: "Malls",       icon: ShoppingBag,     color: "#6C5CB8", emoji: "🛍️" },
  FOOD:    { label: "Food",       plural: "Food",        icon: UtensilsCrossed, color: "#C2453B", emoji: "🍽️" },
  SIGHT:   { label: "Sight",      plural: "Sights",      icon: Building2,       color: "#2F7A8C", emoji: "🏛️" },
  PARK:    { label: "Park",       plural: "Parks",       icon: Trees,           color: "#4E6B35", emoji: "🌳" },
  MARKET:  { label: "Market",     plural: "Markets",     icon: Store,           color: "#B8892E", emoji: "🧺" },
  TRANSIT: { label: "Transport",  plural: "Transport",   icon: Train,           color: "#3D5A80", emoji: "🚇" },
  HEALTH:  { label: "Hospital",   plural: "Hospitals",   icon: HeartPulse,      color: "#D0476A", emoji: "🏥" },
};

/** How each mode is shown, and which Google Maps travel mode gives matching directions. */
export const MODE: Record<TravelMode, { icon: LucideIcon; gmaps: string; verb: string }> = {
  WALK:    { icon: Footprints, gmaps: "walking",     verb: "Walk" },
  METRO:   { icon: Train,      gmaps: "transit",     verb: "Take the metro" },
  AUTO:    { icon: CarTaxiFront,      gmaps: "two-wheeler", verb: "Take an auto" },
  CAB:     { icon: Car,        gmaps: "driving",     verb: "Book a cab" },
  CAR:     { icon: CarFront,   gmaps: "driving",     verb: "Drive" },
  TRAIN:   { icon: Train,      gmaps: "transit",     verb: "See trains and buses" },
  FLIGHT:  { icon: Plane,      gmaps: "",            verb: "Search flights" },
  SCOOTER: { icon: Bike,       gmaps: "two-wheeler", verb: "Rent a scooter" },
};
// autos use road routes like two-wheelers; Google falls back to driving where two-wheeler isn't offered

export const km = (v: number) => (v < 1 ? `${Math.round(v * 1000 / 10) * 10} m` : v < 100 ? `${v.toFixed(1)} km` : `${Math.round(v).toLocaleString("en-IN")} km`);
export const mins = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ""}`.trim());

/** Empty when we have no honest price to show. */
export function fare(o: TravelOption, currency = "INR") {
  if (o.mode === "WALK") return "Free";
  if (o.fareMax === 0) return "";
  if (currency !== "INR") return o.fareMin === o.fareMax ? `about ${money(o.fareMin, currency)}` : `${money(o.fareMin, currency)} to ${money(o.fareMax, currency)}`;
  if (o.perDay) return `${inr(o.fareMin)}/day${o.vehicles > 1 ? ` (${o.vehicles} scooters)` : ""}`;
  return o.fareMin === o.fareMax ? inr(o.fareMin) : `${inr(o.fareMin)}–${inr(o.fareMax).replace("₹", "")}`;
}

/** Turn-by-turn directions open in Google Maps (app or web). No API key needed. */
export function directionsUrl(from: { lat: number; lng: number } | null, to: { lat: number; lng: number }, mode: TravelMode = "CAB") {
  if (mode === "FLIGHT") return "https://www.google.com/travel/flights";
  const p = new URLSearchParams({ api: "1", destination: `${to.lat},${to.lng}`, travelmode: MODE[mode].gmaps });
  if (from) p.set("origin", `${from.lat},${from.lng}`);
  return `https://www.google.com/maps/dir/?${p}`;
}

/** Positions are rounded to ~100 m before they leave the device. */
export const roundCoord = (v: number) => Math.round(v * 1000) / 1000;

/** An Explore link that starts at a given point. */
export const exploreUrl = (s: { name: string; lat: number; lng: number }) => `/explore?lat=${s.lat}&lng=${s.lng}&from=${encodeURIComponent(s.name)}`;

export type Origin = { lat: number; lng: number; label: string; startId?: number; accuracy?: number; me?: boolean };
const KEY = "travvy:origin";

/** The chosen starting point is kept for this tab only (sessionStorage), never sent anywhere else. */
export function saveOrigin(o: Origin | null) {
  try {
    if (o) sessionStorage.setItem(KEY, JSON.stringify(o));
    else sessionStorage.removeItem(KEY);
  } catch { /* private mode */ }
}
export function loadOrigin(): Origin | null {
  try { const v = sessionStorage.getItem(KEY); return v ? (JSON.parse(v) as Origin) : null; } catch { return null; }
}

import { Bike, CarFront, CarTaxiFront, type LucideIcon } from "lucide-react";
import type { VehicleType } from "./types";
import { inr } from "./format";

export const VEHICLE: Record<VehicleType, { label: string; plural: string; icon: LucideIcon; emoji: string; hint: string }> = {
  SCOOTER: { label: "Scooter", plural: "Scooters", icon: Bike, emoji: "🛵", hint: "Easy in traffic, 2 people" },
  MOTORBIKE: { label: "Motorbike", plural: "Motorbikes", icon: Bike, emoji: "🏍️", hint: "Highway trips, 2 people" },
  CAR: { label: "Self-drive car", plural: "Self-drive cars", icon: CarFront, emoji: "🚗", hint: "Families and day trips" },
  CAR_WITH_DRIVER: { label: "Car with driver", plural: "Cars with driver", icon: CarTaxiFront, emoji: "🚖", hint: "No licence needed, relax" },
};
export const VEHICLE_TYPES = Object.keys(VEHICLE) as VehicleType[];

// Shops are in India, so pick-up and return times are entered and shown in Indian time (IST, UTC+5:30)
// whatever the traveller's own time zone is.
const IST_OFFSET_MIN = 330;
const pad = (n: number) => String(n).padStart(2, "0");

/** A Date as the "YYYY-MM-DDTHH:mm" value of a datetime-local input, in IST. */
export function istLocal(d: Date) {
  const t = new Date(d.getTime() + IST_OFFSET_MIN * 60000);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
}

/** A datetime-local value (read as IST) to an ISO timestamp for the API. */
export const toIso = (local: string) => `${local}:00+05:30`;

/** Tomorrow 9 am to 6 pm, IST. */
export function defaultPeriod() {
  const day = istLocal(new Date(Date.now() + 86400000)).slice(0, 10);
  return { start: `${day}T09:00`, end: `${day}T18:00` };
}

const whenFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const when = (iso: string) => whenFmt.format(new Date(iso));

export function hoursBetween(startLocal: string, endLocal: string) {
  const ms = new Date(toIso(endLocal)).getTime() - new Date(toIso(startLocal)).getTime();
  return Number.isFinite(ms) ? ms / 3600000 : NaN;
}

export function duration(h: number) {
  if (!Number.isFinite(h) || h <= 0) return "";
  const hours = Math.ceil(h), d = Math.floor(hours / 24), r = hours % 24;
  return [d ? `${d} day${d === 1 ? "" : "s"}` : "", r ? `${r} h` : ""].filter(Boolean).join(" ");
}

export const rates = (v: { pricePerHour?: number | null; pricePerDay: number }) =>
  v.pricePerHour ? `${inr(v.pricePerHour)}/hr · ${inr(v.pricePerDay)}/day` : `${inr(v.pricePerDay)}/day`;

/** Keep the chosen rental period for this tab, like the explore start point. */
const PERIOD_KEY = "travvy:rental-period";
export function savePeriod(p: { start: string; end: string }) {
  try { sessionStorage.setItem(PERIOD_KEY, JSON.stringify(p)); } catch { /* storage off */ }
}
export function loadPeriod(): { start: string; end: string } {
  const fallback = defaultPeriod();
  try {
    const p = JSON.parse(sessionStorage.getItem(PERIOD_KEY) ?? "null") as { start?: string; end?: string } | null;
    // drop a stored period that has already started
    if (p?.start && p.end && new Date(toIso(p.start)).getTime() > Date.now()) return { start: p.start, end: p.end };
  } catch { /* ignore */ }
  return fallback;
}

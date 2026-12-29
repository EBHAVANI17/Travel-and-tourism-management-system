import { Bike, CarFront, CarTaxiFront, type LucideIcon } from "lucide-react";
import type { VehicleType } from "./types";
import { inr } from "./format";
import { localNow } from "./local-time";

export const VEHICLE: Record<VehicleType, { label: string; plural: string; icon: LucideIcon; emoji: string; hint: string }> = {
  SCOOTER: { label: "Scooter", plural: "Scooters", icon: Bike, emoji: "🛵", hint: "Easy in traffic, 2 people" },
  MOTORBIKE: { label: "Motorbike", plural: "Motorbikes", icon: Bike, emoji: "🏍️", hint: "Highway trips, 2 people" },
  CAR: { label: "Self-drive car", plural: "Self-drive cars", icon: CarFront, emoji: "🚗", hint: "Families and day trips" },
  CAR_WITH_DRIVER: { label: "Car with driver", plural: "Cars with driver", icon: CarTaxiFront, emoji: "🚖", hint: "No licence needed, relax" },
};
export const VEHICLE_TYPES = Object.keys(VEHICLE) as VehicleType[];

// Pick-up and return are typed as the clock on the shop's wall ("2026-05-01T09:00"); the API works out the exact moment.

/** Tomorrow 9 am to 6 pm. */
export function defaultPeriod(zone?: string) {
  const day = localNow(zone, 1440).slice(0, 10);
  return { start: `${day}T09:00`, end: `${day}T18:00` };
}

const ms = (local: string) => new Date(`${local}:00Z`).getTime();
export const addHours = (local: string, h: number) => new Date(ms(local) + h * 3600000).toISOString().slice(0, 16);

export function hoursBetween(startLocal: string, endLocal: string) {
  const d = ms(endLocal) - ms(startLocal);
  return Number.isFinite(d) ? d / 3600000 : NaN;
}

export function duration(h: number) {
  if (!Number.isFinite(h) || h <= 0) return "";
  const hours = Math.ceil(h), d = Math.floor(hours / 24), r = hours % 24;
  return [d ? `${d} day${d === 1 ? "" : "s"}` : "", r ? `${r} h` : ""].filter(Boolean).join(" ");
}

export const rates = (v: { pricePerHour?: number | null; pricePerDay: number }, price: (n: number) => string = inr) =>
  v.pricePerHour ? `${price(v.pricePerHour)}/hr · ${price(v.pricePerDay)}/day` : `${price(v.pricePerDay)}/day`;

/** Keep the chosen rental period for this tab, like the explore start point. */
const PERIOD_KEY = "travvy:rental-period";
export function savePeriod(p: { start: string; end: string }) {
  try { sessionStorage.setItem(PERIOD_KEY, JSON.stringify(p)); } catch { /* storage off */ }
}
export function loadPeriod(zone?: string): { start: string; end: string } {
  const fallback = defaultPeriod(zone);
  try {
    const p = JSON.parse(sessionStorage.getItem(PERIOD_KEY) ?? "null") as { start?: string; end?: string } | null;
    // drop a stored period that has already started
    if (p?.start && p.end && p.start > localNow(zone)) return { start: p.start, end: p.end };
  } catch { /* ignore */ }
  return fallback;
}

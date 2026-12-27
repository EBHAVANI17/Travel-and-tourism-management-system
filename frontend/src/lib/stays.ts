import { BedSingle, Home, Hotel, TreePalm, type LucideIcon } from "lucide-react";
import type { HotelKind } from "./types";

export const KIND: Record<HotelKind, { label: string; plural: string; icon: LucideIcon; emoji: string }> = {
  HOTEL: { label: "Hotel", plural: "Hotels", icon: Hotel, emoji: "🏨" },
  HOMESTAY: { label: "Homestay", plural: "Homestays", icon: Home, emoji: "🏡" },
  HOSTEL: { label: "Hostel", plural: "Hostels", icon: BedSingle, emoji: "🛏️" },
  RESORT: { label: "Resort", plural: "Resorts", icon: TreePalm, emoji: "🌴" },
};
export const KINDS = Object.keys(KIND) as HotelKind[];

const pad = (n: number) => String(n).padStart(2, "0");

/** Today's date in India (YYYY-MM-DD); stays use the property's local calendar. */
export function indiaToday() {
  const t = new Date(Date.now() + 330 * 60000);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const nightsBetween = (a: string, b: string) =>
  Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86400000);

const dayFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
export const day = (d: string) => dayFmt.format(new Date(`${d}T00:00:00Z`));

/** "13:00:00" -> "1 pm" */
export function clock(t: string) {
  const [h, m] = t.split(":").map(Number);
  const hh = h % 12 || 12;
  return `${hh}${m ? `:${pad(m)}` : ""} ${h < 12 ? "am" : "pm"}`;
}

export type StayDates = { checkIn: string; checkOut: string };
const KEY = "travvy:stay-dates";
export function saveDates(d: StayDates) {
  try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage off */ }
}
export function loadDates(): StayDates {
  const tomorrow = addDays(indiaToday(), 1);
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<StayDates> | null;
    if (d?.checkIn && d.checkOut && d.checkIn >= indiaToday()) return { checkIn: d.checkIn, checkOut: d.checkOut };
  } catch { /* ignore */ }
  return { checkIn: tomorrow, checkOut: addDays(tomorrow, 2) };
}

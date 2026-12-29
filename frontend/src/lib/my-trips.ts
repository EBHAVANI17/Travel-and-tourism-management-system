import type { LucideIcon } from "lucide-react";
import { Luggage } from "lucide-react";
import type { Booking, BookingStatus, PaymentState, RentalBooking, StayBooking } from "./types";
import { date } from "./format";
import { directionsUrl } from "./explore";
import { PHOTO } from "./photos";
import { KIND, day } from "./stays";
import { VEHICLE } from "./rentals";
import { when } from "./local-time";

/** A package, stay or rental booking, in the one shape My trips shows. */
export interface TripItem {
  key: string; reference: string; word: "Booking" | "Stay" | "Rental"; title: string; detail: string; dates: string;
  /** first day at the destination, and when it is over */
  day: string; ends: number;
  status: BookingStatus; payment?: PaymentState | null; cancellable: boolean; total: number;
  href: string; cancelPath: string; image?: string | null;
  /** mood photo behind the next trip when the listing has none */
  scene?: string; icon: LucideIcon; directions?: string;
}

const s = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const endOf = (d: string) => new Date(`${d}T23:59:59`).getTime();

export const fromPackage = (b: Booking): TripItem => ({
  key: `p${b.id}`, reference: b.reference, word: "Booking", title: b.packageName, detail: `${b.location} · ${s(b.travelers, "traveller")}`,
  dates: `${date(b.travelDate)} → ${date(b.returnDate)}`, day: b.travelDate, ends: endOf(b.returnDate), status: b.status, payment: b.payment,
  cancellable: b.cancellable, total: b.totalAmount, href: `/trips/${b.id}`, cancelPath: `/bookings/${b.id}/cancel`, image: b.imageUrl, icon: Luggage,
});

export const fromStay = (b: StayBooking): TripItem => ({
  key: `h${b.id}`, reference: b.reference, word: "Stay", title: b.hotelName, detail: `${b.roomName}${b.rooms > 1 ? ` × ${b.rooms}` : ""} · ${s(b.guests, "guest")}`,
  dates: `${day(b.checkIn)} → ${day(b.checkOut)} · ${s(b.nights, "night")}`, day: b.checkIn, ends: endOf(b.checkOut), status: b.status, payment: b.payment,
  cancellable: b.cancellable, total: b.totalAmount, href: `/stays/bookings/${b.id}`, cancelPath: `/stays/bookings/${b.id}/cancel`, image: b.imageUrl,
  icon: KIND[b.kind].icon, directions: directionsUrl(null, { lat: b.hotelLat, lng: b.hotelLng }, "CAB"),
});

/** The return shows only its time when it is on the pick-up day. */
function period(b: RentalBooking) {
  const from = when(b.startAt, b.timeZone), to = when(b.endAt, b.timeZone), day = to.slice(0, to.lastIndexOf(",") + 1);
  return `${from} → ${day && from.startsWith(day) ? to.slice(day.length).trim() : to}`;
}

export const fromRental = (b: RentalBooking): TripItem => ({
  key: `r${b.id}`, reference: b.reference, word: "Rental", title: `${b.model}${b.units > 1 ? ` × ${b.units}` : ""}`, detail: b.shopName,
  dates: period(b),
  day: new Intl.DateTimeFormat("en-CA", { timeZone: b.timeZone }).format(new Date(b.startAt)), ends: new Date(b.endAt).getTime(),
  status: b.status, payment: b.payment, cancellable: b.cancellable, total: b.totalAmount, href: `/rentals/bookings/${b.id}`,
  cancelPath: `/rentals/bookings/${b.id}/cancel`, image: b.imageUrl, icon: VEHICLE[b.type].icon,
  scene: b.type === "SCOOTER" || b.type === "MOTORBIKE" ? PHOTO.roadTrip : undefined,
  directions: directionsUrl(null, { lat: b.shopLat, lng: b.shopLng }, "WALK"),
});

export type TripTab = "upcoming" | "past" | "cancelled";
export const tabOf = (t: TripItem): TripTab => t.status === "CANCELLED" ? "cancelled" : t.status === "COMPLETED" || t.ends < Date.now() ? "past" : "upcoming";

/** "In 12 days", "Tomorrow", "Today" or "Happening now". */
export function countdown(day: string) {
  const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const n = Math.round((Date.parse(`${day}T00:00:00Z`) - today) / 86400000);
  return n < 0 ? "Happening now" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`;
}

const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...o }); return (d: string) => f.format(new Date(`${d}T00:00:00Z`)); };
export const monthOf = fmt({ month: "long", year: "numeric" });
export const weekdayOf = fmt({ weekday: "short" });
export const dayOf = fmt({ day: "numeric" });

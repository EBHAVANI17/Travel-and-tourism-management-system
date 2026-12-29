"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Check, Minus, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { Booking, PackageDetail } from "@/lib/types";
import { useAuth } from "../AuthProvider";
import { Alert } from "../Alert";
import { AboutTotal, Price } from "../Currency";

export function BookingCard({ p, date = "", people = 0 }: { p: PackageDetail; date?: string; people?: number }) {
  const { user } = useAuth();
  const router = useRouter();
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const min = tomorrow > p.availableFrom ? tomorrow : p.availableFrom;
  const [travelers, setTravelers] = useState(people >= 1 && people <= p.maxGroup ? Math.floor(people) : Math.min(2, p.maxGroup));
  const wanted = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= min && date <= p.availableTo ? date : "";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = Number(p.price) * travelers;

  async function book(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const b = await api<Booking>("/bookings", { body: {
        packageId: p.id, travelDate: f.get("travelDate"), travelers, phone: f.get("phone"), specialRequests: f.get("requests") || null,
      } });
      router.push(`/trips/${b.id}?new=1`);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <form id="book" onSubmit={book} className="card grid gap-4 p-6 shadow-lift">
      <div>
        <p className="text-sm text-ink-muted">Price per person</p>
        <p className="text-3xl font-semibold"><Price amount={p.price} /></p>
      </div>
      <label className="field">Travel date
        <span className="relative"><CalendarDays size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input className="input pl-11" type="date" name="travelDate" required defaultValue={wanted} min={min} max={p.availableTo} /></span>
      </label>
      <div className="field">Travellers
        <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-2 py-1.5">
          <button type="button" onClick={() => setTravelers(Math.max(1, travelers - 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist" aria-label="Fewer travellers"><Minus size={16} /></button>
          <output aria-live="polite" className="text-base font-semibold text-ink">{travelers}</output>
          <button type="button" onClick={() => setTravelers(Math.min(p.maxGroup, travelers + 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist" aria-label="More travellers"><Plus size={16} /></button>
        </div>
      </div>
      <label className="field">Contact phone<input className="input" type="tel" name="phone" required defaultValue={user?.phone ?? ""} placeholder="+91 98xxxxxxx" autoComplete="tel" /></label>
      <label className="field">Special requests <span className="font-normal text-ink-muted">(optional)</span>
        <textarea className="input" name="requests" rows={2} maxLength={500} placeholder="Dietary needs, room preference, celebrations..." /></label>
      <div className="flex items-center justify-between border-t border-dashed border-line pt-4">
        <span className="text-ink-soft">Total</span>
        <motion.strong key={total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="text-2xl text-navy">{inr(total)}</motion.strong>
      </div>
      <AboutTotal amount={total} className="-mt-3" />
      <Alert>{error}</Alert>
      {user ? (
        <button disabled={busy || !p.active} className="btn-primary w-full py-3.5">{busy ? "Reserving..." : "Reserve now"}</button>
      ) : (
        <Link href={`/login?next=${encodeURIComponent(`/packages/${p.id}${wanted ? `?date=${wanted}&people=${travelers}` : ""}`)}`} className="btn-primary w-full py-3.5">Sign in to book</Link>
      )}
      <ul className="grid gap-1.5 text-sm text-navy">
        {["No payment taken until the agency confirms", "Free cancellation before travel", "Help on call during your trip"].map((t) =>
          <li key={t} className="flex items-center gap-2"><Check size={15} /> {t}</li>)}
      </ul>
    </form>
  );
}

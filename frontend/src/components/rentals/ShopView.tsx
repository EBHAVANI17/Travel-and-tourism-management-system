"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Check, Clock, IdCard, MapPin, Minus, Navigation, Phone, Plus, ShieldAlert, Users, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { QuoteView, RentalBooking, ShopCard, VehicleCard } from "@/lib/types";
import { directionsUrl, km, loadOrigin, type Origin } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { VEHICLE, hoursBetween, loadPeriod, rates, savePeriod } from "@/lib/rentals";
import { whenTyped } from "@/lib/local-time";
import { Geo } from "./geo";
import { PeriodPicker, type Period } from "./PeriodPicker";
import { useAuth } from "../AuthProvider";
import { Alert } from "../Alert";
import { AboutTotal, Price, useMoney } from "../Currency";

const ExploreMap = dynamic(() => import("../explore/ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-navy-wash" /> });

export function ShopView({ initial }: { initial: ShopCard }) {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [period, setPeriodState] = useState<Period | null>(null);
  const [shop, setShop] = useState(initial);
  const [vehicleId, setVehicleId] = useState<number>(() => {
    const v = Number(params.get("vehicle"));
    return initial.vehicles.some((x) => x.id === v) ? v : initial.vehicles[0]?.id ?? 0;
  });
  const [units, setUnits] = useState(() => Math.min(20, Math.max(1, Number(params.get("units")) || 1)));
  const [quote, setQuote] = useState<QuoteView | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [licence, setLicence] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { setOrigin(loadOrigin()); setPeriodState(loadPeriod(initial.timeZone)); }, [initial.timeZone]);
  const setPeriod = (p: Period) => { setPeriodState(p); savePeriod(p); };
  const valid = period && hoursBetween(period.start, period.end) > 0 ? period : null;
  const vehicle = shop.vehicles.find((v) => v.id === vehicleId);

  // refresh availability for every vehicle, and the exact quote for the chosen one
  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    const t = setTimeout(() => {
      api<ShopCard>(`/rentals/shops/${shop.id}?start=${valid.start}&end=${valid.end}`)
        .then((s) => { if (!cancelled) setShop(s); }).catch(() => { /* keep the last list */ });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [shop.id, valid?.start, valid?.end]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!valid || !vehicleId) return;
    let cancelled = false;
    setQuoteError("");
    const t = setTimeout(() => {
      api<QuoteView>(`/rentals/vehicles/${vehicleId}/quote?start=${valid.start}&end=${valid.end}&units=${units}`)
        .then((q) => { if (!cancelled) setQuote(q); })
        .catch((e) => { if (!cancelled) { setQuote(null); setQuoteError((e as Error).message); } });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [vehicleId, units, valid?.start, valid?.end]); // eslint-disable-line react-hooks/exhaustive-deps

  const distance = useMemo(() => (origin ? Geo.km(origin.lat, origin.lng, shop.lat, shop.lng) : null), [origin, shop]);
  const short = quote ? quote.available < units : false;

  async function book(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid || !vehicle) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const b = await api<RentalBooking>("/rentals/bookings", { body: {
        vehicleId: vehicle.id, startAt: valid.start, endAt: valid.end, units,
        phone: f.get("phone"), notes: f.get("notes") || null, licenceConfirmed: licence,
      } });
      router.push(`/rentals/bookings/${b.id}?new=1`);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  const next = `/rentals/shops/${shop.id}?vehicle=${vehicleId}&units=${units}`;

  return (
    <>
      <section className="px-3 pt-[88px] sm:px-5">
        <div className="relative overflow-hidden rounded-4xl bg-paper px-6 py-10 sm:px-10 lg:px-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-peach/40 blur-3xl" aria-hidden />
          <div className="relative">
            <div><Link href="/rentals" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-navy"><ArrowLeft size={15} /> All rentals</Link></div>
            <p className="eyebrow mt-5">Rental shop · {shop.city}</p>
            <h1 className="mt-3 flex flex-wrap items-center gap-3 text-4xl font-semibold sm:text-5xl">{shop.name}
              {shop.verified
                ? <span className="inline-flex items-center gap-1 rounded-full bg-navy-wash px-3 py-1 text-sm font-bold tracking-normal text-navy"><BadgeCheck size={15} /> Verified by Travvy</span>
                : <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-3 py-1 text-sm font-bold tracking-normal text-[#9A6A12]"><ShieldAlert size={15} /> Not yet verified</span>}
            </h1>
            {shop.description && <p className="mt-3 max-w-2xl text-lg text-ink-soft">{shop.description}</p>}
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <span className="chip"><MapPin size={14} /> {shop.address}{distance != null ? ` · ${km(distance)} from ${origin?.label}` : ""}</span>
              {shop.openHours && <span className="chip"><Clock size={14} /> {shop.openHours}</span>}
              <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="chip hover:border-navy"><Phone size={14} /> {shop.phone}</a>
            </div>
          </div>
        </div>
      </section>

      <section className="container mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-4">
          <div className="card p-5">
            <h2 className="text-xl font-semibold">When do you need it?</h2>
            <div className="mt-3">{period && <PeriodPicker value={period} onChange={setPeriod} zone={shop.timeZone} place={shop.city} />}</div>
          </div>
          <h2 className="mt-2 text-xl font-semibold">Vehicles</h2>
          {shop.vehicles.length === 0 && <p className="card p-8 text-center text-ink-muted">This shop has no vehicles listed right now.</p>}
          <div className="grid gap-3" role="radiogroup" aria-label="Choose a vehicle">
            {shop.vehicles.map((v) => <VehicleOption key={v.id} v={v} selected={v.id === vehicleId} onSelect={() => setVehicleId(v.id)} />)}
          </div>
        </div>

        <div className="grid min-w-0 content-start gap-4 lg:sticky lg:top-24">
          {vehicle && (
            <form onSubmit={book} className="card grid gap-4 p-6 shadow-lift" aria-label="Book this vehicle">
              <div>
                <p className="text-sm text-ink-muted">Your booking</p>
                <p className="text-xl font-semibold">{vehicle.model}</p>
                {valid && <p className="text-sm text-ink-muted">{whenTyped(valid.start)} → {whenTyped(valid.end)}</p>}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">How many?</span>
                <div className="flex items-center gap-1 rounded-full border border-line bg-white px-1.5 py-1">
                  <button type="button" onClick={() => setUnits(Math.max(1, units - 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="Fewer vehicles"><Minus size={14} /></button>
                  <output aria-live="polite" className="min-w-[2rem] text-center font-semibold">{units}</output>
                  <button type="button" onClick={() => setUnits(Math.min(vehicle.units, units + 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="More vehicles"><Plus size={14} /></button>
                </div>
              </div>
              {quote && (
                <div className="grid gap-1.5 rounded-2xl bg-mist p-4 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">{quote.quote.breakdown}</span><span>{inr(quote.quote.total)}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">Refundable deposit, paid at the shop</span><span>{inr(quote.quote.deposit)}</span></div>
                  <div className="mt-1 flex items-center justify-between border-t border-dashed border-line pt-2">
                    <span className="font-semibold">Rental total</span>
                    <motion.strong key={quote.quote.total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="text-2xl text-navy">{inr(quote.quote.total)}</motion.strong>
                  </div>
                  <AboutTotal amount={quote.quote.total} />
                  <p className={clsx("text-xs", short ? "text-danger" : "text-navy")}>
                    {quote.available === 0 ? "Already booked for these times. Try other times or another vehicle."
                      : short ? `Only ${quote.available} free for these times.` : `${quote.available} free for these times.`}
                  </p>
                </div>
              )}
              <Alert>{quoteError}</Alert>
              <label className="field">Your phone<input className="input" type="tel" name="phone" required defaultValue={user?.phone ?? ""} placeholder="+91 98xxxxxxx" autoComplete="tel" /></label>
              <label className="field">Notes for the shop <span className="font-normal text-ink-muted">(optional)</span>
                <textarea className="input" name="notes" rows={2} maxLength={500} placeholder="Extra helmet, child seat, arrival by metro..." /></label>
              {vehicle.licenceRequired && (
                <label className="flex items-start gap-3 rounded-2xl border border-line bg-white p-3 text-sm">
                  <input type="checkbox" checked={licence} onChange={(e) => setLicence(e.target.checked)} className="mt-0.5 h-4 w-4 accent-navy" required />
                  <span>I have a valid driving licence for a {VEHICLE[vehicle.type].label.toLowerCase()} and will bring it, with an ID, at pick-up. <span className="text-ink-muted">Foreign visitors need an International Driving Permit.</span></span>
                </label>
              )}
              <Alert>{error}</Alert>
              {user ? (
                <button disabled={busy || !quote || short} className="btn-primary w-full py-3.5">{busy ? "Booking..." : "Request booking"}</button>
              ) : (
                <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary w-full py-3.5">Sign in to book</Link>
              )}
              <ul className="grid gap-1.5 text-sm text-navy">
                {["Nothing is charged when you book", "Free cancellation until pick-up", "The shop confirms your booking by phone"].map((t) =>
                  <li key={t} className="flex items-center gap-2"><Check size={15} /> {t}</li>)}
              </ul>
            </form>
          )}
          <ExploreMap label="Shop location" className="h-64 overflow-hidden rounded-3xl border border-line shadow-soft" origin={origin}
            shops={[{ id: shop.id, name: shop.name, lat: shop.lat, lng: shop.lng, href: `/rentals/shops/${shop.id}` }]} />
          <Link href={goUrl(shop, shop.name, "WALK")} className="btn-primary w-full"><Building2 size={16} /> See the way in 3D</Link>
          <a href={directionsUrl(origin, shop, "WALK")} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full">
            <Navigation size={16} /> Directions to the shop <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
    </>
  );
}

function VehicleOption({ v, selected, onSelect }: { v: VehicleCard; selected: boolean; onSelect: () => void }) {
  const V = VEHICLE[v.type];
  const { price } = useMoney();
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect}
      className={clsx("card flex flex-wrap items-center gap-4 p-4 text-left transition", selected ? "border-navy shadow-lift ring-2 ring-navy/20" : "hover:border-navy/40")}>
      <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", selected ? "bg-navy text-paper" : "bg-peach-wash text-navy")}><V.icon size={20} /></span>
      <span className="min-w-0 flex-1 basis-52">
        <span className="block font-semibold">{v.model}</span>
        <span className="block text-sm text-ink-muted">{V.label} · <Users size={12} className="inline" /> {v.seats} seats · {rates(v, price)}</span>
        <span className="mt-1 block text-xs text-ink-muted">
          {v.includes ? `${v.includes} · ` : ""}{Number(v.deposit) > 0 ? `${price(v.deposit)} deposit · ` : "No deposit · "}min {v.minHours} h
          {v.licenceRequired ? <> · <IdCard size={11} className="inline" /> licence needed</> : " · no licence needed"}
        </span>
      </span>
      <span className="text-right">
        {v.quote ? <><span className="block text-lg font-semibold"><Price amount={v.quote.total} /></span>
          <span className={clsx("block text-xs", v.available === 0 ? "text-danger" : "text-ink-muted")}>{v.available === 0 ? "Booked" : `${v.available} free`}</span></>
          : v.quoteError ? <span className="block max-w-[11rem] text-xs text-ink-muted">{v.quoteError}</span> : null}
      </span>
    </button>
  );
}

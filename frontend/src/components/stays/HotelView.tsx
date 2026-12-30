"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Check, Coffee, LogIn, LogOut, MapPin, Minus, Navigation, Phone, Plus, ShieldAlert, Users, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { HotelCard, RoomCard, StayBooking, StayQuoteView } from "@/lib/types";
import { directionsUrl, km, loadOrigin, type Origin } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { KIND, clock, day, loadDates, nightsBetween, saveDates, type StayDates } from "@/lib/stays";
import { Geo } from "../rentals/geo";
import { DatesPicker } from "./DatesPicker";
import { Stars } from "./StaysClient";
import { PeopleStepper } from "../explore/OriginPicker";
import { useAuth } from "../AuthProvider";
import { Alert } from "../Alert";
import { AboutTotal, Price } from "../Currency";

const ExploreMap = dynamic(() => import("../explore/ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-navy-wash" /> });

export function HotelView({ initial }: { initial: HotelCard }) {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [dates, setDatesState] = useState<StayDates | null>(null);
  const [hotel, setHotel] = useState(initial);
  const [roomId, setRoomId] = useState<number>(() => {
    const r = Number(params.get("room"));
    return initial.rooms.some((x) => x.id === r) ? r : initial.rooms[0]?.id ?? 0;
  });
  const [guests, setGuests] = useState(() => Math.min(20, Math.max(1, Number(params.get("guests")) || 2)));
  const [count, setCount] = useState(() => Math.min(20, Math.max(1, Number(params.get("rooms")) || 1)));
  const [quote, setQuote] = useState<StayQuoteView | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const K = KIND[hotel.kind];

  useEffect(() => { setOrigin(loadOrigin()); setDatesState(loadDates(initial.timeZone)); }, [initial.timeZone]);
  const setDates = (d: StayDates) => { setDatesState(d); saveDates(d); };
  const valid = dates && nightsBetween(dates.checkIn, dates.checkOut) > 0 ? dates : null;
  const room = hotel.rooms.find((r) => r.id === roomId);
  const needed = room ? Math.ceil(guests / room.capacity) : 1;

  // pick enough rooms for the group when the room type or group size changes
  useEffect(() => { if (room) setCount((c) => Math.max(c, needed)); }, [roomId, guests]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    const t = setTimeout(() => {
      api<HotelCard>(`/stays/hotels/${hotel.id}?checkIn=${valid.checkIn}&checkOut=${valid.checkOut}&guests=${guests}`)
        .then((h) => { if (!cancelled) setHotel(h); }).catch(() => { /* keep the last list */ });
    }, 200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [hotel.id, valid?.checkIn, valid?.checkOut, guests]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!valid || !roomId) return;
    let cancelled = false;
    setQuoteError("");
    const t = setTimeout(() => {
      api<StayQuoteView>(`/stays/rooms/${roomId}/quote?checkIn=${valid.checkIn}&checkOut=${valid.checkOut}&rooms=${count}`)
        .then((q) => { if (!cancelled) setQuote(q); })
        .catch((e) => { if (!cancelled) { setQuote(null); setQuoteError((e as Error).message); } });
    }, 200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [roomId, count, valid?.checkIn, valid?.checkOut]); // eslint-disable-line react-hooks/exhaustive-deps

  const distance = useMemo(() => (origin ? Geo.km(origin.lat, origin.lng, hotel.lat, hotel.lng) : null), [origin, hotel]);
  const short = quote ? quote.available < count : false;
  const tooSmall = room ? guests > count * room.capacity : false;

  async function book(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid || !room) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const b = await api<StayBooking>("/stays/bookings", { body: {
        roomId: room.id, checkIn: valid.checkIn, checkOut: valid.checkOut, rooms: count, guests,
        phone: f.get("phone"), notes: f.get("notes") || null,
      } });
      router.push(`/stays/bookings/${b.id}?new=1`);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  const next = `/stays/hotels/${hotel.id}?room=${roomId}&rooms=${count}&guests=${guests}`;

  return (
    <>
      <section className="px-3 pt-[88px] sm:px-5">
        <div className="relative overflow-hidden rounded-4xl bg-paper px-6 py-10 sm:px-10 lg:px-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-peach/40 blur-3xl" aria-hidden />
          <div className="relative">
            <div><Link href="/stays" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-navy"><ArrowLeft size={15} /> All stays</Link></div>
            <p className="eyebrow mt-5">{K.label} · {hotel.city}</p>
            <h1 className="mt-3 flex flex-wrap items-center gap-3 text-4xl font-semibold sm:text-5xl">{hotel.name}
              {hotel.verified
                ? <span className="inline-flex items-center gap-1 rounded-full bg-navy-wash px-3 py-1 text-sm font-bold tracking-normal text-navy"><BadgeCheck size={15} /> Verified by Travvy</span>
                : <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-3 py-1 text-sm font-bold tracking-normal text-[#9A6A12]"><ShieldAlert size={15} /> Not yet verified</span>}
            </h1>
            {hotel.stars ? <p className="mt-2"><Stars n={hotel.stars} /> <span className="text-sm text-ink-muted">{hotel.stars}-star</span></p> : null}
            {hotel.description && <p className="mt-3 max-w-2xl text-lg text-ink-soft">{hotel.description}</p>}
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <span className="chip"><MapPin size={14} /> {hotel.address}{distance != null ? ` · ${km(distance)} from ${origin?.label}` : ""}</span>
              <span className="chip"><LogIn size={14} /> Check-in from {clock(hotel.checkIn)}</span>
              <span className="chip"><LogOut size={14} /> Check-out by {clock(hotel.checkOut)}</span>
              <a href={`tel:${hotel.phone.replace(/\s/g, "")}`} className="chip hover:border-navy"><Phone size={14} /> {hotel.phone}</a>
            </div>
          </div>
        </div>
      </section>

      <section className="container mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-4">
          <div className="card grid grid-cols-[minmax(0,1fr)] gap-3 p-5">
            <h2 className="text-xl font-semibold">Your dates</h2>
            {dates && <DatesPicker value={dates} onChange={setDates} zone={hotel.timeZone} />}
            <div><PeopleStepper value={guests} onChange={setGuests} /></div>
          </div>
          <h2 className="mt-2 text-xl font-semibold">Rooms</h2>
          {hotel.rooms.length === 0 && <p className="card p-8 text-center text-ink-muted">No rooms are listed right now.</p>}
          <div className="grid gap-3" role="radiogroup" aria-label="Choose a room">
            {hotel.rooms.map((r) => <RoomOption key={r.id} r={r} selected={r.id === roomId} onSelect={() => setRoomId(r.id)} />)}
          </div>
          {hotel.amenities.length > 0 && (
            <div className="card p-5">
              <h2 className="text-lg font-semibold">What this place offers</h2>
              <ul className="mt-3 flex flex-wrap gap-2">{hotel.amenities.map((a) => <li key={a} className="rounded-full bg-mist px-3 py-1.5 text-sm"><Check size={13} className="mr-1 inline text-navy" />{a}</li>)}</ul>
            </div>
          )}
          {hotel.houseRules && <div className="card p-5"><h2 className="text-lg font-semibold">House rules</h2><p className="mt-2 text-sm text-ink-soft">{hotel.houseRules}</p></div>}
        </div>

        <div className="grid min-w-0 content-start gap-4 lg:sticky lg:top-24">
          {room && (
            <form onSubmit={book} className="card grid gap-4 p-6 shadow-lift" aria-label="Book this room">
              <div>
                <p className="text-sm text-ink-muted">Your stay</p>
                <p className="text-xl font-semibold">{room.name}</p>
                {valid && <p className="text-sm text-ink-muted">{day(valid.checkIn)} → {day(valid.checkOut)} · {guests} guest{guests === 1 ? "" : "s"}</p>}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">Rooms</span>
                <div className="flex items-center gap-1 rounded-full border border-line bg-white px-1.5 py-1">
                  <button type="button" onClick={() => setCount(Math.max(1, count - 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="Fewer rooms"><Minus size={14} /></button>
                  <output aria-live="polite" className="min-w-[2rem] text-center font-semibold">{count}</output>
                  <button type="button" onClick={() => setCount(Math.min(room.totalRooms, count + 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="More rooms"><Plus size={14} /></button>
                </div>
              </div>
              {tooSmall && <p className="rounded-2xl bg-sun/15 px-4 py-2.5 text-sm text-[#7A5510]">A {room.name.toLowerCase()} sleeps {room.capacity}. Choose {needed} rooms for {guests} guests.</p>}
              {quote && (
                <div className="grid gap-1.5 rounded-2xl bg-mist p-4 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">{quote.quote.breakdown}</span><span>{inr(quote.quote.total)}</span></div>
                  {room.breakfastIncluded && <p className="text-xs text-navy"><Coffee size={12} className="inline" /> Breakfast included</p>}
                  <div className="mt-1 flex items-center justify-between border-t border-dashed border-line pt-2">
                    <span className="font-semibold">Total, taxes included</span>
                    <motion.strong key={quote.quote.total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="text-2xl text-navy">{inr(quote.quote.total)}</motion.strong>
                  </div>
                  <AboutTotal amount={quote.quote.total} />
                  <p className={clsx("text-xs", short ? "text-danger" : "text-navy")}>
                    {quote.available === 0 ? "Sold out for these dates. Try other dates or another room."
                      : short ? `Only ${quote.available} left for these dates.` : `${quote.available} left for these dates.`}
                  </p>
                </div>
              )}
              <Alert>{quoteError}</Alert>
              <label className="field">Your phone<input className="input" type="tel" name="phone" required defaultValue={user?.phone ?? ""} placeholder="+91 98xxxxxxx" autoComplete="tel" /></label>
              <label className="field">Requests for the property <span className="font-normal text-ink-muted">(optional)</span>
                <textarea className="input" name="notes" rows={2} maxLength={500} placeholder="Arrival time, extra bed, ground floor..." /></label>
              <Alert>{error}</Alert>
              {user ? (
                <button disabled={busy || !quote || short || tooSmall} className="btn-primary w-full py-3.5">{busy ? "Booking..." : "Request booking"}</button>
              ) : (
                <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary w-full py-3.5">Sign in to book</Link>
              )}
              <ul className="grid gap-1.5 text-sm text-navy">
                {["Nothing is charged when you book", "Free cancellation until the day before check-in", "Bring a photo ID for every adult"].map((t) =>
                  <li key={t} className="flex items-center gap-2"><Check size={15} /> {t}</li>)}
              </ul>
            </form>
          )}
          <ExploreMap label="Property location" className="h-64 overflow-hidden rounded-3xl border border-line shadow-soft" origin={origin}
            shops={[{ id: hotel.id, name: hotel.name, lat: hotel.lat, lng: hotel.lng, href: `/stays/hotels/${hotel.id}`, emoji: K.emoji, linkText: "See rooms" }]} />
          <Link href={goUrl(hotel, hotel.name, "CAB")} className="btn-primary w-full"><Building2 size={16} /> See the way in 3D</Link>
          <a href={directionsUrl(origin, hotel, "CAB")} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full">
            <Navigation size={16} /> Directions <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
    </>
  );
}

function RoomOption({ r, selected, onSelect }: { r: RoomCard; selected: boolean; onSelect: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect}
      className={clsx("card flex flex-wrap items-center gap-4 p-4 text-left transition", selected ? "border-navy shadow-lift ring-2 ring-navy/20" : "hover:border-navy/40")}>
      <span className="min-w-0 flex-1 basis-52">
        <span className="block font-semibold">{r.name}</span>
        <span className="block text-sm text-ink-muted">{r.beds ? `${r.beds} · ` : ""}<Users size={12} className="inline" /> sleeps {r.capacity}{r.breakfastIncluded ? " · breakfast included" : ""}</span>
        <span className="mt-1 block text-xs text-ink-muted"><Price amount={r.pricePerNight} />/night{r.weekendPrice && Number(r.weekendPrice) !== Number(r.pricePerNight) ? <> · <Price amount={r.weekendPrice} /> Fri &amp; Sat</> : ""}</span>
      </span>
      <span className="text-right">
        {r.quote ? <><span className="block text-lg font-semibold"><Price amount={r.quote.perRoom} /></span>
          <span className={clsx("block text-xs", r.available === 0 ? "text-danger" : "text-ink-muted")}>{r.available === 0 ? "Sold out" : `per room · ${r.available} left`}</span></> : null}
      </span>
    </button>
  );
}

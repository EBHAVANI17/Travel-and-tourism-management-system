"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { BadgeCheck, Coffee, List, Map as MapIcon, Navigation, ShieldCheck, Star, Users } from "lucide-react";
import { api } from "@/lib/api";
import type { HotelCard, HotelKind, NearbyStays, RoomCard } from "@/lib/types";
import { km, loadOrigin, saveOrigin, type Origin } from "@/lib/explore";
import { KIND, KINDS, loadDates, nightsBetween, saveDates, type StayDates } from "@/lib/stays";
import { OriginPicker, PeopleStepper, useMyLocation } from "../explore/OriginPicker";
import { DatesPicker } from "./DatesPicker";
import { MoreHotels } from "./MoreHotels";
import { Alert } from "../Alert";
import { Price, useMoney } from "../Currency";

const ExploreMap = dynamic(() => import("../explore/ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-navy-wash" /> });
const RADII = [2, 5, 10, 15, 25];

export function StaysClient() {
  const params = useSearchParams();
  const k = params.get("kind")?.toUpperCase() as HotelKind | undefined;
  const [origin, setOriginState] = useState<Origin | null>(null);
  const [dates, setDatesState] = useState<StayDates | null>(null);
  const [kind, setKind] = useState<HotelKind | "ALL">(k && KIND[k] ? k : "ALL");
  const [guests, setGuests] = useState(() => { const g = Number(params.get("guests")); return g >= 1 && g <= 20 ? Math.floor(g) : 2; });
  const [radius, setRadius] = useState(5);
  const [data, setData] = useState<NearbyStays | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // a link from a place page ("Stay near ISKCON") starts the search there
    const lat = Number(params.get("lat")), lng = Number(params.get("lng")), near = params.get("near");
    if (lat && lng && near) setOriginState({ lat, lng, label: near });
    else setOriginState(loadOrigin());
    setDatesState(loadDates());
  }, [params]);
  const setOrigin = (o: Origin) => { setOriginState(o); saveOrigin(o); setActiveId(null); };
  const setDates = (d: StayDates) => { setDatesState(d); saveDates(d); };
  const { price } = useMoney();
  const { locate, busy, error: geoError } = useMyLocation(setOrigin);
  const valid = dates && nightsBetween(dates.checkIn, dates.checkOut) > 0 ? dates : null;

  useEffect(() => {
    if (!origin || !valid) return;
    let cancelled = false;
    setLoading(true); setError("");
    const q = new URLSearchParams({ lat: String(origin.lat), lng: String(origin.lng), radiusKm: String(radius), guests: String(guests),
      checkIn: valid.checkIn, checkOut: valid.checkOut });
    if (kind !== "ALL") q.set("kind", kind);
    const t = setTimeout(() => {
      api<NearbyStays>(`/stays/nearby?${q}`)
        .then((r) => { if (!cancelled) setData(r); })
        .catch((e) => { if (!cancelled) setError((e as Error).message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [origin, valid?.checkIn, valid?.checkOut, radius, kind, guests]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (id: number) => {
    setActiveId(id);
    listRef.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  if (!origin) return (
    <section className="container relative mt-6 md:-mt-12">
      <div className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <h2 className="text-3xl font-semibold">Where do you want to stay?</h2>
          <p className="mt-3 text-ink-soft">Hotels, homestays and hostels near you or near a landmark, with the total for your dates and the rooms still free.</p>
          <button onClick={locate} disabled={busy} className="btn-primary mt-6 py-3.5 text-base"><Navigation size={18} /> {busy ? "Finding you..." : "Near my location"}</button>
          {geoError && <p role="alert" className="mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">{geoError}</p>}
          <p className="mt-5 flex items-start gap-2 text-sm text-ink-muted"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-navy" /> Your position is rounded to about 100 m and never saved.</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-ink-soft">Or stay near a landmark</p>
          <OriginPicker origin={null} onChange={setOrigin} compact />
        </div>
      </div>
    </section>
  );

  return (
    <section className="container relative mt-6 md:-mt-12">
      <div className="card grid grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:p-5">
        <OriginPicker origin={origin} onChange={setOrigin} />
        {dates && <DatesPicker value={dates} onChange={setDates} zone={data?.hotels[0]?.timeZone} />}
        <div className="flex flex-wrap items-center gap-3">
          <div className="-mx-1 flex min-w-0 flex-1 basis-full gap-2 overflow-x-auto px-1 pb-1 lg:basis-0" role="tablist" aria-label="Type of stay">
            <Chip active={kind === "ALL"} onClick={() => setKind("ALL")}>All stays</Chip>
            {KINDS.map((t) => {
              const K = KIND[t];
              return <Chip key={t} active={kind === t} onClick={() => setKind(t)}><K.icon size={14} /> {K.plural}</Chip>;
            })}
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-soft">Within
            <select className="rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold text-ink" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
              {RADII.map((r) => <option key={r} value={r}>{r} km</option>)}
            </select>
          </label>
          <PeopleStepper value={guests} onChange={setGuests} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between lg:hidden">
        <p className="text-sm text-ink-muted">{data?.hotels.length ?? 0} stays</p>
        <button onClick={() => setShowMap(!showMap)} className="btn-ghost py-2 text-sm">{showMap ? <><List size={15} /> List</> : <><MapIcon size={15} /> Map</>}</button>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className={clsx("min-w-0", showMap && "hidden lg:block")}>
          <p className="mb-3 hidden text-sm text-ink-muted lg:block" aria-live="polite">
            {!valid ? "Choose your dates." : loading || !data ? "Searching..."
              : `${data.hotels.length} stay${data.hotels.length === 1 ? "" : "s"} within ${data.radiusKm} km of ${origin.label}`}
          </p>
          <Alert>{error}</Alert>
          {!loading && data && data.hotels.length === 0 && (
            <div className="card p-8 text-center">
              <h3 className="text-lg font-semibold">Nothing to book here yet</h3>
              <p className="mt-2 text-sm text-ink-muted">No hotel or homestay sells rooms on Travvy here yet. Try a wider area or another type of stay.</p>
              {radius < 25 && <button onClick={() => setRadius(RADII.find((r) => r > radius) ?? 25)} className="btn-ghost mt-4">Search a wider area</button>}
            </div>
          )}
          {data?.hotels.length === 0 && <MoreHotels narrow lat={origin.lat} lng={origin.lng} label={origin.label} />}
          <ol ref={listRef} className="grid gap-4 lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-1">
            {data?.hotels.map((h) => <HotelRow key={h.id} h={h} guests={guests} active={h.id === activeId} onHover={() => setActiveId(h.id)} />)}
          </ol>
        </div>
        <div className={clsx("min-w-0", !showMap && "hidden lg:block")}>
          <ExploreMap label="Map of stays" className="h-[65vh] overflow-hidden rounded-3xl border border-line shadow-soft lg:sticky lg:top-24 lg:h-[calc(100vh-130px)]"
            origin={origin} activeId={activeId} onSelect={select}
            shops={(data?.hotels ?? []).map((h) => ({ id: h.id, name: h.name, lat: h.lat, lng: h.lng, href: `/stays/hotels/${h.id}`, emoji: KIND[h.kind].emoji,
              linkText: "See rooms", note: `${h.kindLabel}${h.distanceKm != null ? " · " + km(h.distanceKm) : ""} · from ${price(h.fromPerNight ?? 0)}/night` }))} />
        </div>
      </div>
      {!!data?.hotels.length && <MoreHotels lat={origin.lat} lng={origin.lng} label={origin.label} />}
      <p className="mt-6 text-xs text-ink-muted">Prices are per room per night, with taxes, as set by each property. Nothing is charged when you book: pay at check-in, or online from your booking page where available. Bring a photo ID for every adult.</p>
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button role="tab" aria-selected={active} onClick={onClick}
      className={clsx("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition",
        active ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-navy/50")}>{children}</button>
  );
}

export function Stars({ n }: { n?: number | null }) {
  if (!n) return null;
  return <span className="inline-flex items-center gap-0.5 text-sun" aria-label={`${n}-star`}>{Array.from({ length: n }, (_, i) => <Star key={i} size={12} fill="currentColor" />)}</span>;
}

function HotelRow({ h, guests, active, onHover }: { h: HotelCard; guests: number; active: boolean; onHover: () => void }) {
  const K = KIND[h.kind];
  return (
    <li data-id={h.id} onMouseEnter={onHover} onFocus={onHover}
      className={clsx("card overflow-hidden transition", active ? "border-navy/60 shadow-lift" : "hover:border-navy/30")}>
      <div className="flex gap-4 p-4 sm:p-5">
        <div className="relative hidden h-24 w-28 shrink-0 overflow-hidden rounded-2xl bg-navy-wash sm:grid sm:place-items-center">
          {/* partner photos can be on any host, so a plain img (not next/image) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {h.imageUrl ? <img src={h.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" /> : <K.icon size={30} className="text-navy" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-semibold leading-snug"><Link href={`/stays/hotels/${h.id}`} className="hover:text-navy">{h.name}</Link></h3>
            {h.distanceKm != null && <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-xs font-bold">{km(h.distanceKm)}</span>}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="font-semibold uppercase tracking-wider text-navy">{h.kindLabel}</span><Stars n={h.stars} />
            {h.verified && <span className="inline-flex items-center gap-1 rounded-full bg-navy-wash px-2 py-0.5 text-[11px] font-bold text-navy"><BadgeCheck size={12} /> Verified</span>}
          </p>
          <p className="mt-1 text-sm text-ink-muted">{h.address}</p>
          {h.amenities.length > 0 && <p className="mt-1.5 line-clamp-1 text-xs text-ink-soft">{h.amenities.slice(0, 5).join(" · ")}</p>}
        </div>
      </div>
      <ul className="grid gap-2 border-t border-line bg-mist/40 p-3 sm:px-5">
        {h.rooms.map((r) => <RoomLine key={r.id} r={r} hotelId={h.id} guests={guests} />)}
      </ul>
    </li>
  );
}

function RoomLine({ r, hotelId, guests }: { r: RoomCard; hotelId: number; guests: number }) {
  const full = r.available === 0;
  const short = r.available != null && r.available > 0 && r.available < r.roomsNeeded;
  const blocked = full || short || !!r.quoteError || !r.quote;
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-semibold leading-snug">{r.name}</p>
        <p className="text-xs text-ink-muted">{r.beds ? `${r.beds} · ` : ""}<Users size={11} className="inline" /> sleeps {r.capacity}
          {r.breakfastIncluded && <> · <Coffee size={11} className="inline" /> breakfast</>}</p>
      </div>
      <div className="text-right">
        {r.quote && !r.quoteError ? <>
          <p className="font-semibold"><Price amount={r.quote.total} /></p>
          <p className="text-[11px] text-ink-muted">{full ? <span className="text-danger">Sold out for these dates</span>
            : short ? <span className="text-[#9A6A12]">Only {r.available} left</span>
            : `${r.quote.nights} night${r.quote.nights === 1 ? "" : "s"}${r.roomsNeeded > 1 ? `, ${r.roomsNeeded} rooms for ${guests}` : ""}`}</p>
        </> : <p className="max-w-[12rem] text-xs text-ink-muted">{r.quoteError}</p>}
      </div>
      <Link href={`/stays/hotels/${hotelId}?room=${r.id}&rooms=${r.roomsNeeded}&guests=${guests}`} aria-disabled={blocked}
        className={clsx("btn py-2 text-sm", blocked ? "pointer-events-none bg-line text-ink-muted" : "btn-primary")}>Select</Link>
    </li>
  );
}

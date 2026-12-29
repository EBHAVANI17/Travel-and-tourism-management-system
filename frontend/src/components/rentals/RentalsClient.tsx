"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { BadgeCheck, ChevronRight, IdCard, List, Map as MapIcon, Navigation, ShieldCheck, Store, Users } from "lucide-react";
import { api } from "@/lib/api";
import type { NearbyShops, ShopCard, VehicleCard, VehicleType } from "@/lib/types";
import { km, loadOrigin, saveOrigin, type Origin } from "@/lib/explore";
import { VEHICLE, VEHICLE_TYPES, loadPeriod, rates, savePeriod, hoursBetween } from "@/lib/rentals";
import { OriginPicker, PeopleStepper, useMyLocation } from "../explore/OriginPicker";
import { PeriodPicker, type Period } from "./PeriodPicker";
import { Alert } from "../Alert";
import { Price, useMoney } from "../Currency";

const ExploreMap = dynamic(() => import("../explore/ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-navy-wash" /> });
const RADII = [2, 5, 10, 15, 25];

export function RentalsClient() {
  const params = useSearchParams();
  const initialType = params.get("type")?.toUpperCase() as VehicleType | undefined;
  const [origin, setOriginState] = useState<Origin | null>(null);
  const [period, setPeriodState] = useState<Period | null>(null);
  const [type, setType] = useState<VehicleType | "ALL">(initialType && VEHICLE[initialType] ? initialType : "ALL");
  const [people, setPeople] = useState(2);
  const [radius, setRadius] = useState(5);
  const [data, setData] = useState<NearbyShops | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => { setOriginState(loadOrigin()); setPeriodState(loadPeriod()); }, []);
  const setOrigin = (o: Origin) => { setOriginState(o); saveOrigin(o); setActiveId(null); };
  const setPeriod = (p: Period) => { setPeriodState(p); savePeriod(p); };
  const { price } = useMoney();
  const { locate, busy, error: geoError } = useMyLocation(setOrigin);
  const validPeriod = period && hoursBetween(period.start, period.end) > 0 ? period : null;

  useEffect(() => {
    if (!origin || !validPeriod) return;
    let cancelled = false;
    setLoading(true); setError("");
    const q = new URLSearchParams({ lat: String(origin.lat), lng: String(origin.lng), radiusKm: String(radius), start: validPeriod.start, end: validPeriod.end });
    if (type !== "ALL") q.set("type", type);
    const t = setTimeout(() => {
      api<NearbyShops>(`/rentals/nearby?${q}`)
        .then((r) => { if (!cancelled) setData(r); })
        .catch((e) => { if (!cancelled) setError((e as Error).message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 250); // wait for typing in the time fields to settle
    return () => { cancelled = true; clearTimeout(t); };
  }, [origin, validPeriod?.start, validPeriod?.end, radius, type]); // eslint-disable-line react-hooks/exhaustive-deps

  const vehicleCount = useMemo(() => data?.shops.reduce((n, s) => n + s.vehicles.length, 0) ?? 0, [data]);
  const select = (id: number) => {
    setActiveId(id);
    listRef.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  if (!origin) return (
    <section className="container relative mt-6 md:-mt-12">
      <div className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <h2 className="text-3xl font-semibold">Where do you want to pick up?</h2>
          <p className="mt-3 text-ink-soft">We&rsquo;ll show rental shops near you with scooters, bikes and cars, the price for your exact times, and what&rsquo;s free to book.</p>
          <button onClick={locate} disabled={busy} className="btn-primary mt-6 py-3.5 text-base"><Navigation size={18} /> {busy ? "Finding you..." : "Use my location"}</button>
          {geoError && <p role="alert" className="mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">{geoError}</p>}
          <p className="mt-5 flex items-start gap-2 text-sm text-ink-muted"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-navy" /> Your position is rounded to about 100 m and never saved.</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-ink-soft">Or pick a landmark</p>
          <OriginPicker origin={null} onChange={setOrigin} compact />
        </div>
      </div>
    </section>
  );

  return (
    <section className="container relative mt-6 md:-mt-12">
      <div className="card grid grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:p-5">
        <OriginPicker origin={origin} onChange={setOrigin} />
        {period && <PeriodPicker value={period} onChange={setPeriod} zone={data?.shops[0]?.timeZone} />}
        <div className="flex flex-wrap items-center gap-3">
          <div className="-mx-1 flex min-w-0 flex-1 basis-full gap-2 overflow-x-auto px-1 pb-1 lg:basis-0" role="tablist" aria-label="Vehicle type">
            <Chip active={type === "ALL"} onClick={() => setType("ALL")}>All vehicles</Chip>
            {VEHICLE_TYPES.map((t) => {
              const V = VEHICLE[t];
              return <Chip key={t} active={type === t} onClick={() => setType(t)}><V.icon size={14} /> {V.plural}</Chip>;
            })}
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-soft">Within
            <select className="rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold text-ink" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
              {RADII.map((r) => <option key={r} value={r}>{r} km</option>)}
            </select>
          </label>
          <PeopleStepper value={people} onChange={setPeople} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between lg:hidden">
        <p className="text-sm text-ink-muted">{data?.shops.length ?? 0} shops</p>
        <button onClick={() => setShowMap(!showMap)} className="btn-ghost py-2 text-sm">{showMap ? <><List size={15} /> List</> : <><MapIcon size={15} /> Map</>}</button>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className={clsx("min-w-0", showMap && "hidden lg:block")}>
          <p className="mb-3 hidden text-sm text-ink-muted lg:block" aria-live="polite">
            {!validPeriod ? "Choose your pick-up and return times." : loading || !data ? "Searching..."
              : `${vehicleCount} vehicle${vehicleCount === 1 ? "" : "s"} at ${data.shops.length} shop${data.shops.length === 1 ? "" : "s"} within ${data.radiusKm} km of ${origin.label}`}
          </p>
          <Alert>{error}</Alert>
          {!loading && data && data.shops.length === 0 && (
            <div className="card p-8 text-center">
              <Store className="mx-auto text-ink-muted" />
              <h3 className="mt-3 text-lg font-semibold">No rental shops here yet</h3>
              <p className="mt-2 text-sm text-ink-muted">We&rsquo;re adding partners every week. Try a wider area or another vehicle type.</p>
              {radius < 25 && <button onClick={() => setRadius(RADII.find((r) => r > radius) ?? 25)} className="btn-ghost mt-4">Search a wider area</button>}
            </div>
          )}
          <ol ref={listRef} className="grid gap-4 lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-1">
            {data?.shops.map((s) => <ShopRow key={s.id} s={s} people={people} active={s.id === activeId} onHover={() => setActiveId(s.id)} />)}
          </ol>
        </div>
        <div className={clsx("min-w-0", !showMap && "hidden lg:block")}>
          <ExploreMap label="Map of rental shops" className="h-[65vh] overflow-hidden rounded-3xl border border-line shadow-soft lg:sticky lg:top-24 lg:h-[calc(100vh-130px)]"
            origin={origin} activeId={activeId} onSelect={select}
            shops={(data?.shops ?? []).map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, href: `/rentals/shops/${s.id}`,
              note: `${s.distanceKm != null ? km(s.distanceKm) + " · " : ""}from ${price(s.fromPerDay ?? 0)}/day` }))} />
        </div>
      </div>
      <p className="mt-6 text-xs text-ink-muted">Prices are set by each shop and include the items listed. Nothing is charged when you book: pay the rental at pick-up, or online from your booking page where available. The refundable deposit is always paid at the shop.</p>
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

function ShopRow({ s, people, active, onHover }: { s: ShopCard; people: number; active: boolean; onHover: () => void }) {
  return (
    <li data-id={s.id} onMouseEnter={onHover} onFocus={onHover}
      className={clsx("card p-4 transition sm:p-5", active ? "border-navy/60 shadow-lift" : "hover:border-navy/30")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold leading-snug">
            <Link href={`/rentals/shops/${s.id}`} className="hover:text-navy">{s.name}</Link>
            {s.verified && <span className="inline-flex items-center gap-1 rounded-full bg-navy-wash px-2 py-0.5 text-[11px] font-bold text-navy"><BadgeCheck size={12} /> Verified</span>}
          </h3>
          <p className="mt-0.5 text-sm text-ink-muted">{s.address}{s.openHours ? ` · ${s.openHours}` : ""}</p>
        </div>
        {s.distanceKm != null && <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-xs font-bold">{km(s.distanceKm)}</span>}
      </div>
      <ul className="mt-4 grid gap-2">
        {s.vehicles.map((v) => <VehicleLine key={v.id} v={v} shopId={s.id} people={people} />)}
      </ul>
      <Link href={`/rentals/shops/${s.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-navy hover:underline">Shop details &amp; directions <ChevronRight size={14} /></Link>
    </li>
  );
}

export function needed(v: { seats: number }, people: number) { return Math.max(1, Math.ceil(people / v.seats)); }

function VehicleLine({ v, shopId, people }: { v: VehicleCard; shopId: number; people: number }) {
  const V = VEHICLE[v.type];
  const { price } = useMoney();
  const n = needed(v, people);
  const soldOut = v.available === 0;
  const short = v.available != null && v.available > 0 && v.available < n;
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peach-wash text-navy" aria-hidden><V.icon size={18} /></span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-semibold leading-snug">{v.model}</p>
        <p className="text-xs text-ink-muted">
          {V.label} · <Users size={11} className="inline" /> {v.seats} · {rates(v, price)}
          {v.licenceRequired ? <> · <IdCard size={11} className="inline" /> Licence</> : " · No licence needed"}
        </p>
      </div>
      <div className="text-right">
        {v.quote ? <>
          <p className="font-semibold"><Price amount={v.quote.total * n} />{n > 1 && <span className="text-xs font-normal text-ink-muted"> for {n}</span>}</p>
          <p className="text-[11px] text-ink-muted">{soldOut ? <span className="text-danger">Booked for these times</span>
            : short ? <span className="text-[#9A6A12]">Only {v.available} free</span>
            : n > 1 ? `${n} needed for ${people} people` : `${v.available} free`}</p>
        </> : <p className="max-w-[12rem] text-xs text-ink-muted">{v.quoteError}</p>}
      </div>
      <Link href={`/rentals/shops/${shopId}?vehicle=${v.id}&units=${n}`} aria-disabled={soldOut || !v.quote}
        className={clsx("btn py-2 text-sm", soldOut || !v.quote ? "pointer-events-none bg-line text-ink-muted" : "btn-primary")}>Book</Link>
    </li>
  );
}

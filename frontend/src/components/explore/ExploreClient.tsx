"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { ChevronRight, List, Map as MapIcon, Navigation, Search, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import type { ExploreMeta, NearbyPlace, NearbyResult, PlaceCategory } from "@/lib/types";
import { CITIES } from "@/lib/photos";
import { img } from "@/lib/format";
import { CATEGORY, MODE, fare, km, loadOrigin, mins, saveOrigin, type Origin } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { OriginPicker, PeopleStepper, useMyLocation } from "./OriginPicker";
import { PlaceSearch } from "./PlaceSearch";
import { Alert } from "../Alert";

const ExploreMap = dynamic(() => import("./ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-navy-wash" /> });

const RADII = [1, 2, 3, 5, 10, 15];
const PAGE = 40;

export function ExploreClient({ meta }: { meta: ExploreMeta }) {
  const [origin, setOriginState] = useState<Origin | null>(null);
  const [radius, setRadius] = useState(3);
  const [people, setPeople] = useState(2);
  const [cat, setCat] = useState<PlaceCategory | "ALL">("ALL");
  const [q, setQ] = useState("");
  const [data, setData] = useState<NearbyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [show, setShow] = useState(PAGE);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const url = new URLSearchParams(window.location.search);
    const n = Number(url.get("people")); // from the home page search
    if (n >= 1 && n <= 20) setPeople(Math.floor(n));
    const c = url.get("show")?.toUpperCase(); // e.g. /explore?show=food
    if (c && c in CATEGORY) setCat(c as PlaceCategory);
    // a link can carry the starting point: /explore?lat=48.858&lng=2.295&from=Paris
    const lat = Number(url.get("lat")), lng = Number(url.get("lng"));
    if (url.get("lat") && url.get("lng") && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) setOrigin({ lat, lng, label: (url.get("from") || "this point").slice(0, 80) });
    else setOriginState(loadOrigin());
  }, []);
  const setOrigin = (o: Origin) => { setOriginState(o); saveOrigin(o); setActiveId(null); };
  const { locate, busy, error: geoError } = useMyLocation(setOrigin);

  useEffect(() => {
    if (!origin) return;
    let cancelled = false;
    setLoading(true); setError("");
    api<NearbyResult>(`/explore/nearby?lat=${origin.lat}&lng=${origin.lng}&radiusKm=${radius}&people=${people}&limit=300`)
      .then((r) => { if (!cancelled) setData(r); })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [origin, radius, people]);

  const counts = useMemo(() => {
    const c = new Map<PlaceCategory, number>();
    data?.results.forEach((r) => c.set(r.place.category, (c.get(r.place.category) ?? 0) + 1));
    return c;
  }, [data]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.results ?? []).filter((r) => (cat === "ALL" || r.place.category === cat)
      && (!term || `${r.place.name} ${r.place.summary} ${r.place.address ?? ""}`.toLowerCase().includes(term)));
  }, [data, cat, q]);

  useEffect(() => { setShow(PAGE); }, [data, cat, q]);

  const select = (id: number) => {
    setActiveId(id);
    const i = shown.findIndex((r) => r.place.id === id);
    if (i >= show) { setShow(i + 1); setTimeout(() => listRef.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: "nearest" }), 60); return; }
    listRef.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  if (!origin) {
    return (
      <section className="container relative mt-6 md:-mt-12">
        <div className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h2 className="text-3xl font-semibold">Where are you starting from?</h2>
            <p className="mt-3 text-ink-soft">Share your location, or type any city in the world, to see sights, restaurants, hotels, markets, parks and transport around it, how far each one is and the best way to get there.</p>
            <button onClick={locate} disabled={busy} className="btn-primary mt-6 py-3.5 text-base"><Navigation size={18} /> {busy ? "Finding you..." : "Use my location"}</button>
            {geoError && <p role="alert" className="mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">{geoError}</p>}
            <p className="mt-5 flex items-start gap-2 text-sm text-ink-muted"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-navy" /> Your position stays on this device. Only a point rounded to about 100 m is used for the search, and it is never saved with your name or account.</p>
          </div>
          <div>
            <PlaceSearch label="Starting point" value="" onPick={setOrigin} placeholder="Type any city or landmark" inputClassName="input min-h-12 pl-10" />
            <p className="mt-5 text-sm font-semibold text-ink-soft">Or jump to</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CITIES.slice(0, 6).map((c) => (
                <button key={c.name} type="button" onClick={() => setOrigin({ lat: c.lat, lng: c.lng, label: c.name })}
                  className="group relative h-24 overflow-hidden rounded-3xl text-left text-paper">
                  <Image src={img(c.photo, 400)} alt="" fill sizes="220px" className="object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-navy-dark/85 to-transparent" />
                  <strong className="absolute bottom-3 left-4 text-sm">{c.name}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="container relative mt-6 md:-mt-12">
      <div className="card grid gap-4 p-4 sm:p-5">
        <OriginPicker origin={origin} onChange={setOrigin} />
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 basis-60">
            <span className="sr-only">Filter places</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input className="input py-2.5 pl-10 text-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, e.g. museum, café, park" />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-soft">Within
            <select className="rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold text-ink" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
              {RADII.map((r) => <option key={r} value={r}>{r} km</option>)}
            </select>
          </label>
          <PeopleStepper value={people} onChange={setPeople} />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Categories">
          <CatChip active={cat === "ALL"} onClick={() => setCat("ALL")} label="All" count={data?.results.length} />
          {meta.categories.map((c) => {
            const C = CATEGORY[c];
            return <CatChip key={c} active={cat === c} onClick={() => setCat(c)} label={C.plural} count={counts.get(c) ?? 0} color={C.color} Icon={C.icon} />;
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between lg:hidden">
        <p className="text-sm text-ink-muted">{shown.length} place{shown.length === 1 ? "" : "s"}</p>
        <button onClick={() => setShowMap(!showMap)} className="btn-ghost py-2 text-sm">{showMap ? <><List size={15} /> List</> : <><MapIcon size={15} /> Map</>}</button>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className={clsx("min-w-0", showMap && "hidden lg:block")}>
          <p className="mb-3 hidden text-sm text-ink-muted lg:block" aria-live="polite">
            {loading || !data ? `Looking around ${origin.label}. A new area can take a few seconds.` : `${shown.length} place${shown.length === 1 ? "" : "s"} within ${data.radiusKm} km of ${origin.label}`}
          </p>
          <Alert>{error}</Alert>
          {!loading && data?.live === "UNAVAILABLE" && <p role="status" className="mb-3 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">The live map service is busy, so some places are missing. Try again in a few minutes.</p>}
          {loading && !data && <div className="grid gap-3" aria-hidden>{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-3xl bg-navy-wash" />)}</div>}
          {!loading && data && shown.length === 0 && (
            <div className="card p-8 text-center">
              <h3 className="text-lg font-semibold">Nothing here yet</h3>
              <p className="mt-2 text-sm text-ink-muted">
                {data.results.length === 0
                  ? `We couldn't find places within ${radius} km of here. Try a bigger distance or the nearest town.`
                  : "No places match that filter. Try another category."}
              </p>
              {radius < 15 && <button onClick={() => setRadius(RADII.find((r) => r > radius) ?? 15)} className="btn-ghost mt-4">Search a wider area</button>}
            </div>
          )}
          <ol ref={listRef} className="grid gap-3 lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-1">
            {shown.slice(0, show).map((r) => <PlaceRow key={r.place.id} r={r} active={r.place.id === activeId} onHover={() => setActiveId(r.place.id)} />)}
            {shown.length > show && <li><button type="button" onClick={() => setShow(show + PAGE)} className="btn-ghost w-full">Show {Math.min(PAGE, shown.length - show)} more</button></li>}
          </ol>
        </div>
        <div className={clsx("min-w-0", !showMap && "hidden lg:block")}>
          <ExploreMap className="h-[65vh] overflow-hidden rounded-3xl border border-line shadow-soft lg:sticky lg:top-24 lg:h-[calc(100vh-130px)]"
            origin={origin} pins={shown.map((r) => ({ place: r.place, distanceKm: r.distanceKm }))} activeId={activeId} onSelect={select} />
        </div>
      </div>
      <p className="mt-6 flex items-start gap-2 text-xs text-ink-muted"><Sparkles size={14} className="mt-0.5 shrink-0" />
        Distances are by road (estimated). Times and fares are estimates from local rates and change with traffic, time of day and demand. Live places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a>; city list from <a href="https://www.geonames.org" target="_blank" rel="noopener noreferrer" className="underline">GeoNames</a> (CC BY 4.0).</p>
    </section>
  );
}

function CatChip({ active, onClick, label, count, color, Icon }: { active: boolean; onClick: () => void; label: string; count?: number; color?: string; Icon?: typeof Search }) {
  return (
    <button role="tab" aria-selected={active} onClick={onClick} disabled={count === 0 && !active}
      className={clsx("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition disabled:opacity-40",
        active ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-navy/50")}>
      {Icon && <Icon size={14} style={{ color: active ? undefined : color }} />}{label}
      {count != null && <span className={clsx("rounded-full px-1.5 text-[11px]", active ? "bg-paper/20" : "bg-mist")}>{count}</span>}
    </button>
  );
}

function PlaceRow({ r, active, onHover }: { r: NearbyPlace; active: boolean; onHover: () => void }) {
  const C = CATEGORY[r.place.category];
  const best = r.best;
  const M = best ? MODE[best.mode] : null;
  return (
    <li data-id={r.place.id} onMouseEnter={onHover} onFocus={onHover}
      className={clsx("card flex gap-4 p-4 transition", active ? "border-navy/60 shadow-lift" : "hover:border-navy/30")}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-paper" style={{ background: C.color }} aria-hidden><C.icon size={20} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold leading-snug">
            <Link href={`/explore/${r.place.id}`} className="hover:text-navy">{r.place.name}</Link>
          </h3>
          <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-xs font-bold">{km(r.roadKm)}</span>
        </div>
        <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider" style={{ color: C.color }}>{C.label}{r.place.openHours ? <span className="font-normal normal-case tracking-normal text-ink-muted"> · {r.place.openHours}</span> : null}</p>
        <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{r.place.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {best && M && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-peach-wash px-3 py-1.5 text-xs font-semibold">
              <M.icon size={14} className="text-navy" /> {best.label} · {mins(best.minutes)}{fare(best, r.currency) && ` · ${fare(best, r.currency)}`}
            </span>
          )}
          <Link href={goUrl(r.place, r.place.name, best?.mode)} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-navy hover:text-navy">
            <Navigation size={13} /> Directions
          </Link>
          <Link href={`/explore/${r.place.id}`} className="inline-flex items-center gap-1 px-1 text-xs font-semibold text-navy hover:underline">All ways to go <ChevronRight size={13} /></Link>
        </div>
      </div>
    </li>
  );
}

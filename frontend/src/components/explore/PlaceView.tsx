"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Clock, Hotel, Info, Lightbulb, MapPin, Navigation, Ticket, Timer } from "lucide-react";
import { api } from "@/lib/api";
import type { ExploreMeta, PlaceDetail, TravelOption } from "@/lib/types";
import { CATEGORY, MODE, directionsUrl, fare, km, loadOrigin, mins, saveOrigin, type Origin } from "@/lib/explore";
import { OriginPicker, PeopleStepper } from "./OriginPicker";
import { RentalsNearby } from "../rentals/RentalsNearby";
import { Alert } from "../Alert";

const ExploreMap = dynamic(() => import("./ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-moss-wash" /> });

export function PlaceView({ initial, meta }: { initial: PlaceDetail; meta: ExploreMeta }) {
  const [origin, setOriginState] = useState<Origin | null>(null);
  const [people, setPeople] = useState(2);
  const [detail, setDetail] = useState<PlaceDetail>(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const p = detail.place;
  const C = CATEGORY[p.category];

  useEffect(() => { setOriginState(loadOrigin()); }, []);
  const setOrigin = (o: Origin) => { setOriginState(o); saveOrigin(o); };

  useEffect(() => {
    if (!origin) return;
    let cancelled = false;
    setLoading(true); setError("");
    api<PlaceDetail>(`/explore/places/${p.id}?lat=${origin.lat}&lng=${origin.lng}&people=${people}`)
      .then((d) => { if (!cancelled) setDetail(d); })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [origin, people, p.id]);

  const travel = origin ? detail.travel : undefined;
  const facts = [
    p.address && { icon: MapPin, label: p.address },
    p.openHours && { icon: Clock, label: p.openHours },
    p.entryFee && { icon: Ticket, label: p.entryFee },
    detail.visitMins && { icon: Timer, label: `Plan about ${mins(detail.visitMins)}` },
  ].filter(Boolean) as { icon: typeof MapPin; label: string }[];

  return (
    <>
      <section className="px-3 pt-[88px] sm:px-5">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-paper px-6 py-10 sm:px-10 lg:px-14">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-25 blur-3xl" style={{ background: C.color }} aria-hidden />
          <Link href="/explore" className="relative inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"><ArrowLeft size={15} /> Explore nearby</Link>
          <div className="relative mt-5 flex flex-wrap items-start gap-5">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl text-paper shadow-soft" style={{ background: C.color }} aria-hidden><C.icon size={28} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.color }}>{C.label} · {p.city}</p>
              <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{p.name}</h1>
              <p className="mt-3 max-w-2xl text-lg text-ink-soft">{p.summary}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {facts.map((f) => <li key={f.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-sm"><f.icon size={14} className="text-moss" />{f.label}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="min-w-0">
          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold">How to get there</h2>
              {origin && <PeopleStepper value={people} onChange={setPeople} />}
            </div>
            <div className="mt-4"><OriginPicker startPoints={meta.startPoints} origin={origin} onChange={setOrigin} compact /></div>
            <Alert>{error}</Alert>
            {!origin && <p className="mt-4 rounded-2xl bg-lime-wash px-4 py-3 text-sm text-ink-soft">Choose where you&rsquo;re starting from to see distance, travel time and fares for every way of getting here.</p>}
            {travel && (
              <div className={clsx("mt-5 transition", loading && "opacity-60")} aria-busy={loading}>
                <p className="text-sm text-ink-muted">From <strong className="text-ink">{origin!.label}</strong>: about <strong className="text-ink">{km(travel.roadKm)}</strong> by road ({km(travel.straightKm)} in a straight line)</p>
                {travel.options.length === 0 && <p className="mt-4 text-sm text-ink-muted">No travel options are set up for this distance yet.</p>}
                <ul className="mt-4 grid gap-3">
                  {[...travel.options].sort((a, b) => Number(b.mode === travel.recommended) - Number(a.mode === travel.recommended))
                    .map((o) => <OptionCard key={o.mode} o={o} best={o.mode === travel.recommended} why={travel.why} href={directionsUrl(origin, p, o.mode)} />)}
                </ul>
                <p className="mt-4 flex items-start gap-2 text-xs text-ink-muted"><Info size={14} className="mt-0.5 shrink-0" />Times and fares are estimates from local rates and change with traffic, time of day and demand.</p>
              </div>
            )}
          </div>

          {(detail.description || detail.tips) && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {detail.description && <div className="card p-6"><h2 className="text-lg font-semibold">About</h2><p className="mt-2 leading-relaxed text-ink-soft">{detail.description}</p></div>}
              {detail.tips && <div className="rounded-3xl bg-lime-wash p-6"><h2 className="flex items-center gap-2 text-lg font-semibold"><Lightbulb size={18} className="text-moss" /> Local tip</h2><p className="mt-2 leading-relaxed text-ink-soft">{detail.tips}</p></div>}
            </div>
          )}

          {detail.around.length > 0 && (
            <div className="mt-8">
              <h2 className="text-2xl font-semibold">Also near here</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {detail.around.map((a) => {
                  const A = CATEGORY[a.place.category];
                  return (
                    <Link key={a.place.id} href={`/explore/${a.place.id}`} className="card flex items-center gap-3 p-3.5 transition hover:border-moss/40">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-paper" style={{ background: A.color }}><A.icon size={17} /></span>
                      <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{a.place.name}</strong><span className="text-xs text-ink-muted">{A.label} · {km(a.distanceKm)} from here</span></span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <RentalsNearby lat={origin?.lat ?? p.lat} lng={origin?.lng ?? p.lng} label={origin?.label ?? p.name} />
            {[{ icon: Hotel, t: "Stay nearby", d: "Hotels and homestays close to this place." }].map((x) => (
              <div key={x.t} className="flex items-center gap-3 rounded-3xl border border-dashed border-line p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-moss-wash text-moss"><x.icon size={18} /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm">{x.t}</strong><span className="text-xs text-ink-muted">{x.d}</span></span>
                <span className="rounded-full bg-lime px-2.5 py-1 text-[11px] font-bold">Coming soon</span>
              </div>
            ))}
          </div>
        </div>

        <aside className="min-w-0">
          <div className="lg:sticky lg:top-24">
            <ExploreMap className="h-80 overflow-hidden rounded-3xl border border-line shadow-soft lg:h-[460px]" origin={origin}
              pins={[{ place: p }, ...detail.around.map((a) => ({ place: a.place, distanceKm: a.distanceKm }))]} activeId={p.id} route={origin ? p : null} />
            <a href={directionsUrl(origin, p, travel?.recommended)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 w-full py-3.5">
              <Navigation size={17} /> Open directions in Google Maps <ArrowUpRight size={15} />
            </a>
            <p className="mt-2 text-center text-xs text-ink-muted">{p.lat.toFixed(4)}, {p.lng.toFixed(4)} · location is approximate</p>
          </div>
        </aside>
      </section>
    </>
  );
}

function OptionCard({ o, best, why, href }: { o: TravelOption; best: boolean; why?: string; href: string }) {
  const M = MODE[o.mode];
  return (
    <li className={clsx("rounded-3xl border p-4 transition", best ? "border-moss bg-moss-wash/60" : "border-line bg-white")}>
      <div className="flex flex-wrap items-center gap-4">
        <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", best ? "bg-moss text-paper" : "bg-cream text-ink")}><M.icon size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">{o.label}
            {best && <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold"><BadgeCheck size={12} /> Best way</span>}
          </p>
          <p className="text-sm text-ink-muted">
            {o.perDay ? `Ride ~${mins(o.minutes)}` : `~${mins(o.minutes)}`}
            {o.vehicles > 1 && !o.perDay ? ` · ${o.vehicles} vehicles for your group` : ""}
            {o.fromStation && o.toStation ? ` · ${o.fromStation.replace(" Metro Station", "")} → ${o.toStation.replace(" Metro Station", "")}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold">{fare(o)}</p>
          {o.mode !== "WALK" && !o.perDay && <p className="text-[11px] text-ink-muted">{o.mode === "METRO" ? "total, all tickets" : "estimate"}</p>}
        </div>
      </div>
      {(best && why) || o.notes ? (
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-line/70 pt-3">
          <p className="min-w-0 flex-1 basis-60 text-sm text-ink-soft">{best && why ? <strong className="text-ink">{why} </strong> : null}{o.notes}</p>
          {o.mode === "SCOOTER" ? (
            <Link href="/rentals?type=SCOOTER" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-moss hover:text-moss">
              <M.icon size={13} /> Find a scooter
            </Link>
          ) : (
            <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-moss hover:text-moss">
              <Navigation size={13} /> {M.verb} <ArrowUpRight size={12} />
            </a>
          )}
        </div>
      ) : null}
    </li>
  );
}

"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, ArrowUpRight, Clock, Globe2, Info, Lightbulb, MapPin, Navigation, Phone, Ticket, Timer } from "lucide-react";
import { api } from "@/lib/api";
import type { PlaceDetail } from "@/lib/types";
import { CATEGORY, directionsUrl, km, loadOrigin, mins, saveOrigin, type Origin } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { OptionCard } from "../travel/OptionCard";
import { OriginPicker, PeopleStepper } from "./OriginPicker";
import { RentalsNearby } from "../rentals/RentalsNearby";
import { StaysNearby } from "../stays/StaysNearby";
import { Alert } from "../Alert";

const ExploreMap = dynamic(() => import("./ExploreMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[inherit] bg-navy-wash" /> });

export function PlaceView({ initial }: { initial: PlaceDetail }) {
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
        <div className="relative overflow-hidden rounded-4xl bg-paper px-6 py-10 sm:px-10 lg:px-14">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-25 blur-3xl" style={{ background: C.color }} aria-hidden />
          <Link href="/explore" className="relative inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"><ArrowLeft size={15} /> Explore nearby</Link>
          <div className="relative mt-5 flex flex-wrap items-start gap-5">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl text-paper shadow-soft" style={{ background: C.color }} aria-hidden><C.icon size={28} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.color }}>{C.label} · {p.city}</p>
              <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{p.name}</h1>
              <p className="mt-3 max-w-2xl text-lg text-ink-soft">{p.summary}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {facts.map((f) => <li key={f.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-sm"><f.icon size={14} className="text-navy" />{f.label}</li>)}
              </ul>
              {(p.website || p.phone) && (
                <p className="mt-4 flex flex-wrap gap-2 text-sm">
                  {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="btn-ghost py-2 text-sm"><Globe2 size={15} /> Website <ArrowUpRight size={13} /></a>}
                  {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="btn-ghost py-2 text-sm"><Phone size={15} /> {p.phone}</a>}
                </p>
              )}
              {p.category === "STAY" && p.source === "OSM" && <p className="mt-3 text-sm text-ink-muted">This hotel doesn&rsquo;t sell rooms on Travvy yet. Contact it directly, or see <Link className="font-semibold text-navy underline" href={`/stays?lat=${p.lat}&lng=${p.lng}&near=${encodeURIComponent(p.name)}`}>stays you can book nearby</Link>.</p>}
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
            <div className="mt-4"><OriginPicker origin={origin} onChange={setOrigin} compact /></div>
            <Alert>{error}</Alert>
            {!origin && <p className="mt-4 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">Choose where you&rsquo;re starting from to see distance, travel time and fares for every way of getting here.</p>}
            {travel && (
              <div className={clsx("mt-5 transition", loading && "opacity-60")} aria-busy={loading}>
                <p className="text-sm text-ink-muted">From <strong className="text-ink">{origin!.label}</strong>: about <strong className="text-ink">{km(travel.roadKm)}</strong> by road ({km(travel.straightKm)} in a straight line)</p>
                {travel.options.length === 0 && <p className="mt-4 text-sm text-ink-muted">No travel options are set up for this distance yet.</p>}
                <ul className="mt-4 grid gap-3">
                  {[...travel.options].sort((a, b) => Number(b.mode === travel.recommended) - Number(a.mode === travel.recommended))
                    .map((o) => <OptionCard key={o.mode} o={o} best={o.mode === travel.recommended} why={travel.why} currency={travel.currency} href={directionsUrl(origin, p, o.mode)} />)}
                </ul>
                <p className="mt-4 flex items-start gap-2 text-xs text-ink-muted"><Info size={14} className="mt-0.5 shrink-0" />Times and fares are estimates from typical local rates and change with traffic, time of day and demand.</p>
              </div>
            )}
          </div>

          {(detail.description || detail.tips) && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {detail.description && <div className="card p-6"><h2 className="text-lg font-semibold">About</h2><p className="mt-2 leading-relaxed text-ink-soft">{detail.description}</p></div>}
              {detail.tips && <div className="rounded-3xl bg-peach-wash p-6"><h2 className="flex items-center gap-2 text-lg font-semibold"><Lightbulb size={18} className="text-navy" /> Local tip</h2><p className="mt-2 leading-relaxed text-ink-soft">{detail.tips}</p></div>}
            </div>
          )}

          {detail.around.length > 0 && (
            <div className="mt-8">
              <h2 className="text-2xl font-semibold">Also near here</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {detail.around.map((a) => {
                  const A = CATEGORY[a.place.category];
                  return (
                    <Link key={a.place.id} href={`/explore/${a.place.id}`} className="card flex items-center gap-3 p-3.5 transition hover:border-navy/40">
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
            <StaysNearby lat={p.lat} lng={p.lng} label={p.name} />
          </div>
        </div>

        <aside className="min-w-0">
          <div className="lg:sticky lg:top-24">
            <ExploreMap className="h-80 overflow-hidden rounded-3xl border border-line shadow-soft lg:h-[460px]" origin={origin}
              pins={[{ place: p }, ...detail.around.map((a) => ({ place: a.place, distanceKm: a.distanceKm }))]} activeId={p.id} route={origin ? p : null} />
            <Link href={goUrl(p, p.name, travel?.recommended)} className="btn-primary mt-4 w-full py-3.5"><Navigation size={17} /> Go there on the 3D map</Link>
            <a href={directionsUrl(origin, p, travel?.recommended)} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-2 w-full">
              Open directions in Google Maps <ArrowUpRight size={15} />
            </a>
            <p className="mt-2 text-center text-xs text-ink-muted">{p.lat.toFixed(4)}, {p.lng.toFixed(4)} · location is approximate{p.source === "OSM" && <><br />Details © OpenStreetMap contributors. Check opening times before you go.</>}</p>
          </div>
        </aside>
      </section>
    </>
  );
}

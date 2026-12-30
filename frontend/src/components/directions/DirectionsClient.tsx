"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import {
  ArrowUp, ArrowUpLeft, ArrowUpRight, Bike, Building2, CarFront, CornerUpLeft, CornerUpRight, Eye, Flag, Footprints, Globe2, Info,
  Layers, Navigation, RefreshCw, RotateCw, Square, Undo2, type LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import type { TravelPlan } from "@/lib/types";
import { directionsUrl, exploreUrl, loadOrigin, mins, roundCoord, saveOrigin, type Origin } from "@/lib/explore";
import { dist, googleEarthUrl, progress, streetViewUrl, type GoMode, type LngLat, type StreetRoute } from "@/lib/navigate";
import { GOOGLE_KEY } from "@/lib/map";
import { OriginPicker } from "../explore/OriginPicker";
import { Alert } from "../Alert";
import type { View } from "./Map3D";

const Blank = () => <div className="h-full w-full animate-pulse bg-navy-wash" />;
const Map3D = dynamic(() => import("./Map3D"), { ssr: false, loading: Blank });
const Google3D = dynamic(() => import("./Google3D"), { ssr: false, loading: Blank });
const FlatMap = dynamic(() => import("../explore/ExploreMap"), { ssr: false, loading: Blank });

const MODES: { id: GoMode; label: string; icon: LucideIcon; google: "CAB" | "WALK" | "SCOOTER" }[] = [
  { id: "CAR", label: "Car or taxi", icon: CarFront, google: "CAB" },
  { id: "BIKE", label: "Cycle", icon: Bike, google: "SCOOTER" },
  { id: "WALK", label: "Walk", icon: Footprints, google: "WALK" },
];
const TURN: Record<string, LucideIcon> = {
  arrive: Flag, roundabout: RotateCw, straight: ArrowUp, uturn: Undo2, left: CornerUpLeft, "sharp left": CornerUpLeft, "slight left": ArrowUpLeft,
  right: CornerUpRight, "sharp right": CornerUpRight, "slight right": ArrowUpRight,
};
const NOTE: Partial<Record<StreetRoute["state"], string>> = {
  OFF: "Turn-by-turn routes are switched off on this site. Google Maps can guide you instead.",
  UNAVAILABLE: "The route service is busy. Try again in a minute, or use Google Maps.",
  NO_ROUTE: "There's no route by street for this way of travelling. Try another one.",
};
const PREFERS = "travvy:google3d";
const OFF_ROUTE = 60, ARRIVED = 30;

export function DirectionsClient({ to, name, by }: { to: LngLat; name: string; by: GoMode }) {
  const [origin, setOriginState] = useState<Origin | null>(null);
  const [mode, setMode] = useState<GoMode>(by);
  const [route, setRoute] = useState<StreetRoute | null>(null);
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const [view, setView] = useState<View>("3d");
  const [google3d, setGoogle3d] = useState(false);
  const [googleDown, setGoogleDown] = useState(false);
  const [flatOnly, setFlatOnly] = useState(false);
  const [stepNo, setStepNo] = useState<number | null>(null);
  const [me, setMe] = useState<(LngLat & { accuracy: number }) | null>(null);
  const [going, setGoing] = useState(false);
  const [geoError, setGeoError] = useState("");
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOriginState(loadOrigin());
    try { setGoogle3d(!!GOOGLE_KEY && localStorage.getItem(PREFERS) === "1"); } catch { /* private mode */ }
  }, []);
  const pickMap = (g: boolean) => {
    setGoogle3d(g); setGoogleDown(false);
    try { if (g) localStorage.setItem(PREFERS, "1"); else localStorage.removeItem(PREFERS); } catch { /* private mode */ }
  };
  const noGoogle = useCallback(() => { setGoogle3d(false); setGoogleDown(true); }, []);
  const setOrigin = useCallback((o: Origin) => { setOriginState(o); saveOrigin(o); setStepNo(null); }, []);
  const lat = to.lat, lng = to.lng;

  useEffect(() => {
    if (!origin) return;
    let cancelled = false;
    setLoading(true); setError("");
    const q = `fromLat=${origin.lat}&fromLng=${origin.lng}&toLat=${lat}&toLng=${lng}`;
    api<StreetRoute>(`/explore/directions?${q}&mode=${mode}`)
      .then(async (r) => {
        const p = r.state === "TOO_FAR" ? await api<TravelPlan>(`/explore/route?${q}`) : null;
        if (!cancelled) { setRoute(r); setPlan(p); setStepNo(null); }
      })
      .catch((e) => { if (!cancelled) { setRoute(null); setError((e as Error).message); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [origin, mode, lat, lng, tries]);

  // live guidance: the exact position stays in this browser
  useEffect(() => {
    if (!going) return;
    if (!("geolocation" in navigator)) { setGeoError("This browser can't share a location."); setGoing(false); return; }
    const id = navigator.geolocation.watchPosition(
      (p) => { setGeoError(""); setMe({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }); },
      (e) => {
        setGeoError(e.code === 1 ? "Allow location for this site to be guided live." : "Can't find your position right now. Guidance goes on when it's back.");
        if (e.code === 1) setGoing(false);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    let lock: { release: () => Promise<void> } | undefined, over = false;
    (navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen")
      .then((l) => { if (over) l.release().catch(() => {}); else lock = l; }).catch(() => { /* the screen may switch off */ });
    window.TravvyAndroid?.keepAwake(true); // the Android app keeps the screen on itself
    return () => { over = true; window.TravvyAndroid?.keepAwake(false); navigator.geolocation.clearWatch(id); lock?.release().catch(() => {}); setMe(null); };
  }, [going]);

  const ok = route?.state === "OK" ? route : null;
  const at = useMemo(() => (going && me && ok ? progress(ok, me) : null), [going, me, ok]);
  const arrived = !!at && at.left < ARRIVED && at.off < OFF_ROUTE;
  const lost = !!at && !!me && at.off > OFF_ROUTE + Math.min(me.accuracy, 100);
  const line = useMemo<[number, number][]>(() => ok?.line ?? [], [ok]);
  const from = useMemo(() => (origin ? { lat: origin.lat, lng: origin.lng } : null), [origin]);
  const target = useMemo(() => ({ lat, lng }), [lat, lng]);
  const step = ok && stepNo != null ? ok.steps[stepNo] ?? null : null;
  const next = at && ok ? ok.steps[at.next] : null;
  const NextIcon = next ? TURN[next.turn] ?? ArrowUp : ArrowUp;
  const google = MODES.find((m) => m.id === mode)!.google;

  const go = () => { setGeoError(""); setStepNo(null); setGoing(true); top.current?.scrollIntoView({ block: "start" }); };
  const fromHere = () => { if (me) setOrigin({ lat: roundCoord(me.lat), lng: roundCoord(me.lng), label: "Your location", me: true }); };

  return (
    <section ref={top} className="container grid gap-5 pb-4 pt-24 lg:grid-cols-[400px_minmax(0,1fr)]">
      <div className="relative order-1 h-[58vh] overflow-hidden rounded-3xl border border-line shadow-soft lg:sticky lg:top-24 lg:order-2 lg:h-[calc(100vh-120px)]">
        {google3d
          ? <Google3D from={from} to={target} name={name} line={line} me={going ? me : null} heading={at?.heading ?? 0} view={view} step={step} onFail={noGoogle} />
          : flatOnly
          ? <FlatMap label="Map of the way there" className="h-full" origin={going && me ? { ...me, label: "You" } : origin} path={line}
              shops={[{ id: 0, name, ...target, href: exploreUrl({ name, ...target }), emoji: "📍", linkText: "What's around" }]} />
          : <Map3D from={from} to={target} line={line} me={going ? me : null} heading={at?.heading ?? 0} view={view} step={step} onFail={() => setFlatOnly(true)} />}
        {(google3d || !flatOnly) && !going && (
          <div className="absolute left-3 top-3 z-[500] flex gap-1 rounded-full bg-white/95 p-1 shadow-soft" role="group" aria-label="Map view">
            {([["3d", "3D", Building2], ["flat", "Flat", Layers], ["around", "Look around", Eye]] as [View, string, LucideIcon][]).map(([v, label, Icon]) => (
              <button key={v} type="button" aria-pressed={view === v && !step} onClick={() => { setStepNo(null); setView(v); }}
                className={clsx("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold", view === v && !step ? "bg-ink text-paper" : "hover:bg-mist")}><Icon size={14} /> {label}</button>
            ))}
          </div>
        )}
        {GOOGLE_KEY && !going && (
          <button type="button" aria-pressed={google3d} onClick={() => pickMap(!google3d)}
            className="absolute left-3 top-[4.25rem] z-[500] inline-flex min-h-10 items-center gap-2 rounded-full bg-white/95 px-4 text-xs font-semibold text-ink shadow-soft hover:bg-white">
            <Globe2 size={15} /> {google3d ? "Back to the simple map" : "See it in Google 3D"}
          </button>
        )}
        {going && (
          <div className="absolute inset-x-3 top-3 z-[500] rounded-3xl bg-navy p-4 text-paper shadow-lift" role="status">
            {arrived ? <p className="flex items-center gap-3 text-lg font-semibold"><Flag size={26} /> You&rsquo;re at {name}</p>
              : !me ? <p className="text-sm">Finding your position...</p>
              : lost ? <div className="flex flex-wrap items-center gap-3"><p className="min-w-0 flex-1 text-sm">You&rsquo;re {dist(at!.off)} from the route.</p><button type="button" onClick={fromHere} className="btn bg-paper py-2 text-sm text-ink"><RefreshCw size={14} /> Route from here</button></div>
              : next && <div className="flex items-center gap-4"><NextIcon size={34} className="shrink-0" /><div className="min-w-0"><p className="text-2xl font-semibold leading-tight">{dist(at!.toNext)}</p><p className="truncate text-sm text-paper/85">{next.text}</p></div></div>}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-paper/20 pt-3 text-sm">
              <span>{at && !arrived && !lost && ok ? `${dist(at.left)} to go · about ${mins(Math.max(1, Math.ceil(ok.minutes * at.left / Math.max(1, ok.meters))))}` : ""}</span>
              <button type="button" onClick={() => setGoing(false)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-paper/15 px-3 font-semibold hover:bg-paper/25"><Square size={12} fill="currentColor" /> Stop</button>
            </div>
          </div>
        )}
      </div>

      <div className="order-2 min-w-0 lg:order-1">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-navy">Directions</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{name}</h1>
        <div className="mt-5"><OriginPicker origin={origin} onChange={setOrigin} compact /></div>

        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="How you're travelling">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}
              className={clsx("grid min-h-16 place-items-center gap-1 rounded-2xl border px-2 py-2.5 text-xs font-semibold transition", mode === m.id ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-navy/50")}>
              <m.icon size={19} /> {m.label}
            </button>
          ))}
        </div>

        <Alert>{error}</Alert>
        {geoError && <p role="alert" className="mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">{geoError}</p>}
        {!origin && <p className="mt-4 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">Share your location or type where you&rsquo;re starting from to see the way there.</p>}
        {origin && loading && !route && <div className="mt-4 h-28 animate-pulse rounded-3xl bg-navy-wash" aria-hidden />}
        {googleDown && <p role="status" className="mt-4 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">Google&rsquo;s 3D map can&rsquo;t be shown right now, so here is ours.</p>}
        {flatOnly && !google3d && <p className="mt-4 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">The 3D map can&rsquo;t be shown right now, so here is the flat one.</p>}

        <div aria-busy={loading} className={clsx("transition", loading && "opacity-60")}>
          {ok && (
            <div className="card mt-4 p-5">
              <p className="flex flex-wrap items-baseline gap-x-3"><strong className="text-3xl font-semibold tracking-tight">{mins(ok.minutes)}</strong><span className="text-ink-muted">{dist(ok.meters)} from {origin!.label}</span></p>
              <p className="mt-1 text-xs text-ink-muted">Without traffic. Your start is rounded to about 100 m.</p>
              {!going && <button type="button" onClick={go} className="btn-primary mt-4 w-full py-3.5"><Navigation size={17} /> Guide me live</button>}
            </div>
          )}
          {route && NOTE[route.state] && (
            <div role="status" className="mt-4 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">{NOTE[route.state]}
              {route.state === "UNAVAILABLE" && <button type="button" onClick={() => setTries(tries + 1)} className="ml-2 font-semibold text-navy underline">Try again</button>}</div>
          )}
          {route?.state === "TOO_FAR" && (
            <div role="status" className="mt-4 rounded-2xl bg-peach-wash px-4 py-3 text-sm text-ink-soft">
              That&rsquo;s too far for this way of travelling{plan ? `: about ${Math.round(plan.straightKm).toLocaleString("en-IN")} km in a straight line` : ""}.
              {plan?.recommended === "FLIGHT" && <> Flying makes sense. <a className="font-semibold text-navy underline" href={directionsUrl(from, target, "FLIGHT")} target="_blank" rel="noopener noreferrer">Search flights</a></>}
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <Out href={googleEarthUrl(target)} icon={Globe2}>Google 3D view</Out>
          <Out href={streetViewUrl(target)} icon={Eye}>Street View</Out>
          <Out href={directionsUrl(from, target, google)} icon={Navigation} wide>Open in Google Maps</Out>
        </div>

        {ok && (
          <ol className="mt-6 grid" aria-label="Turns">
            {ok.steps.map((s, i) => {
              const Icon = TURN[s.turn] ?? ArrowUp;
              const now = going ? at?.next === i : stepNo === i;
              return (
                <li key={i} className="border-b border-line last:border-0">
                  <button type="button" disabled={going || (flatOnly && !google3d)} onClick={() => { setStepNo(i); if (window.innerWidth < 1024) top.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }} aria-current={now ? "step" : undefined}
                    className={clsx("flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left text-sm", now ? "bg-navy-wash" : "enabled:hover:bg-mist")}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-navy"><Icon size={17} /></span>
                    <span className="min-w-0 flex-1 font-medium">{s.text}</span>
                    {s.meters > 0 && <span className="shrink-0 text-xs text-ink-muted">{dist(s.meters)}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-6 flex items-start gap-2 text-xs text-ink-muted"><Info size={14} className="mt-0.5 shrink-0" /><span>Follow road signs and local rules; a route can be out of date. Map and routes © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a>.</span></p>
        <Link href={exploreUrl({ name, ...target })} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline">See what&rsquo;s around {name}</Link>
      </div>
    </section>
  );
}

function Out({ href, icon: Icon, wide, children }: { href: string; icon: LucideIcon; wide?: boolean; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={clsx("btn-ghost min-h-11 justify-center px-3 py-2 text-sm", wide && "col-span-2")}><Icon size={15} /> {children} <ArrowUpRight size={13} /></a>;
}

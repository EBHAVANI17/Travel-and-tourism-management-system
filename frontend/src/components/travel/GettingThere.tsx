"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { api } from "@/lib/api";
import type { TravelPlan } from "@/lib/types";
import { directionsUrl, exploreUrl, km, loadOrigin, saveOrigin, type Origin } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { OriginPicker } from "../explore/OriginPicker";
import { Alert } from "../Alert";
import { OptionCard } from "./OptionCard";

/** "How do I get to this trip from where I am?", from anywhere to anywhere. */
export function GettingThere({ name, lat, lng }: { name: string; lat: number; lng: number }) {
  const [origin, setOriginState] = useState<Origin | null>(null);
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { setOriginState(loadOrigin()); }, []);
  useEffect(() => {
    if (!origin) return;
    let cancelled = false;
    setError("");
    api<TravelPlan>(`/explore/route?fromLat=${origin.lat}&fromLng=${origin.lng}&toLat=${lat}&toLng=${lng}`)
      .then((r) => { if (!cancelled) setPlan(r); })
      .catch((e) => { if (!cancelled) setError((e as Error).message); });
    return () => { cancelled = true; };
  }, [origin, lat, lng]);
  const set = (o: Origin) => { setOriginState(o); saveOrigin(o); };

  return (
    <>
      <h2 className="text-2xl font-semibold">Getting to {name.split(",")[0]}</h2>
      <p className="mt-2 text-ink-soft">See how far it is from you and the best way to travel there.</p>
      <div className="relative z-20 mt-4"><OriginPicker origin={origin} onChange={set} compact /></div>
      <Alert>{error}</Alert>
      {origin && plan && (
        <>
          <p className="mt-5 text-sm text-ink-muted">From <strong className="text-ink">{origin.label}</strong>: <strong className="text-ink">{km(plan.straightKm)}</strong> in a straight line</p>
          <ul className="mt-3 grid gap-3">
            {[...plan.options].sort((a, b) => Number(b.mode === plan.recommended) - Number(a.mode === plan.recommended))
              .map((o) => <OptionCard key={o.mode} o={o} best={o.mode === plan.recommended} why={plan.why} currency={plan.currency} href={directionsUrl(origin, { lat, lng }, o.mode)} />)}
          </ul>
          {plan.straightKm <= 600 && <Link href={goUrl({ lat, lng }, name.split(",")[0])} className="btn-soft mt-3"><Compass size={16} /> See the way in 3D</Link>}
          <p className="mt-3 text-xs text-ink-muted">Times are estimates from the distance, not a timetable. Travel to the starting point is not part of the trip price unless it says so.</p>
        </>
      )}
      <Link href={exploreUrl({ name: name.split(",")[0], lat, lng })} className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline"><Compass size={17} strokeWidth={1.6} /> See what&rsquo;s around {name.split(",")[0]}</Link>
    </>
  );
}

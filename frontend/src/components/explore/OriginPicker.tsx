"use client";
import { useState } from "react";
import clsx from "clsx";
import { Crosshair, Loader2, MapPin, Minus, Plus, Users } from "lucide-react";
import type { StartPoint } from "@/lib/types";
import { roundCoord, type Origin } from "@/lib/explore";

const GEO_ERRORS: Record<number, string> = {
  1: "Location access is blocked. Allow it for this site in your browser settings, or pick a starting point below.",
  2: "We couldn't find your position. Check that location services are on, or pick a starting point.",
  3: "Finding your location took too long. Try again, or pick a starting point.",
};

export function useMyLocation(onFound: (o: Origin) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locate = () => {
    setError("");
    if (!("geolocation" in navigator)) { setError("This browser can't share a location. Pick a starting point instead."); return; }
    if (!window.isSecureContext) { setError("Location only works on a secure (https) connection. Pick a starting point instead."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onFound({ lat: roundCoord(pos.coords.latitude), lng: roundCoord(pos.coords.longitude), label: "Your location", accuracy: Math.round(pos.coords.accuracy) });
      },
      (err) => { setBusy(false); setError(GEO_ERRORS[err.code] ?? "Couldn't get your location."); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };
  return { locate, busy, error };
}

export function OriginPicker({ startPoints, origin, onChange, compact }: {
  startPoints: StartPoint[]; origin: Origin | null; onChange: (o: Origin) => void; compact?: boolean;
}) {
  const { locate, busy, error } = useMyLocation(onChange);
  const pick = (id: string) => {
    const s = startPoints.find((p) => String(p.id) === id);
    if (s) onChange({ lat: s.lat, lng: s.lng, label: s.name, startId: s.id });
  };
  return (
    <div className="grid gap-2">
      <div className={clsx("flex flex-wrap items-center gap-2", compact && "text-sm")}>
        <button type="button" onClick={locate} disabled={busy}
          className={clsx("btn py-2.5", origin && !origin.startId ? "bg-moss text-paper" : "btn-lime")}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={16} />} {busy ? "Locating..." : "Use my location"}
        </button>
        <span className="text-xs text-ink-muted">or start from</span>
        <label className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Starting point</span>
          <MapPin size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-moss" />
          <select className="input py-2.5 pl-9 text-sm" value={origin?.startId ?? ""} onChange={(e) => pick(e.target.value)}>
            <option value="" disabled>{origin && !origin.startId ? "Your location" : "Choose a landmark..."}</option>
            {groupByCity(startPoints).map(([city, pts]) => (
              <optgroup key={city} label={city}>{pts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
            ))}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-2.5 text-sm text-danger">{error}</p>}
      {origin && !origin.startId && (
        <p className="text-xs text-ink-muted">
          {origin.accuracy ? `Located to within about ${origin.accuracy < 1000 ? `${origin.accuracy} m` : `${(origin.accuracy / 1000).toFixed(1)} km`}. ` : ""}
          Your position is rounded to ~100 m and never stored.
        </p>
      )}
    </div>
  );
}

function groupByCity(points: StartPoint[]) {
  const m = new Map<string, StartPoint[]>();
  points.forEach((p) => m.set(p.city, [...(m.get(p.city) ?? []), p]));
  return Array.from(m.entries());
}

export function PeopleStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-line bg-white px-1.5 py-1" role="group" aria-label="Group size">
      <Users size={15} className="ml-1.5 text-ink-muted" aria-hidden />
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" aria-label="Fewer people"><Minus size={14} /></button>
      <output aria-live="polite" className="min-w-[4.5rem] text-center text-sm font-semibold">{value} {value === 1 ? "person" : "people"}</output>
      <button type="button" onClick={() => onChange(Math.min(20, value + 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" aria-label="More people"><Plus size={14} /></button>
    </div>
  );
}

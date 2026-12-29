"use client";
import { useState } from "react";
import clsx from "clsx";
import { Crosshair, Loader2, Minus, Plus, Users } from "lucide-react";
import { roundCoord, type Origin } from "@/lib/explore";
import { PlaceSearch } from "./PlaceSearch";

const GEO_ERRORS: Record<number, string> = {
  1: "Location access is blocked. Allow it for this site in your browser settings, or type a city or landmark instead.",
  2: "We couldn't find your position. Check that location services are on, or type a city.",
  3: "Finding your location took too long. Try again, or type a city.",
};

export function useMyLocation(onFound: (o: Origin) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locate = () => {
    setError("");
    if (!("geolocation" in navigator)) { setError("This browser can't share a location. Type a city instead."); return; }
    if (!window.isSecureContext) { setError("Location only works on a secure (https) connection. Type a city instead."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onFound({ lat: roundCoord(pos.coords.latitude), lng: roundCoord(pos.coords.longitude), label: "Your location", me: true, accuracy: Math.round(pos.coords.accuracy) });
      },
      (err) => { setBusy(false); setError(GEO_ERRORS[err.code] ?? "Couldn't get your location."); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };
  return { locate, busy, error };
}

export function OriginPicker({ origin, onChange, compact }: {
  origin: Origin | null; onChange: (o: Origin) => void; compact?: boolean;
}) {
  const { locate, busy, error } = useMyLocation(onChange);
  return (
    <div className="grid gap-2">
      <div className={clsx("flex flex-wrap items-center gap-2", compact && "text-sm")}>
        <button type="button" onClick={locate} disabled={busy}
          className={clsx("btn py-2.5", origin?.me ? "bg-navy text-paper" : "btn-soft")}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={16} />} {busy ? "Locating..." : "Use my location"}
        </button>
        <span className="text-xs text-ink-muted">or start from</span>
        <PlaceSearch label="Starting point" value={origin?.label ?? ""} onPick={onChange} className="min-w-0 flex-1 basis-56" inputClassName="input py-2.5 pl-10 text-sm" />
      </div>
      {error && <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-2.5 text-sm text-danger">{error}</p>}
      {origin?.me && (
        <p className="text-xs text-ink-muted">
          {origin.accuracy ? `Located to within about ${origin.accuracy < 1000 ? `${origin.accuracy} m` : `${(origin.accuracy / 1000).toFixed(1)} km`}. ` : ""}
          Your position is rounded to ~100 m and never stored.
        </p>
      )}
    </div>
  );
}

export function PeopleStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-line bg-white px-1.5 py-1" role="group" aria-label="Group size">
      <Users size={15} className="ml-1.5 text-ink-muted" aria-hidden />
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="Fewer people"><Minus size={14} /></button>
      <output aria-live="polite" className="min-w-[4.5rem] text-center text-sm font-semibold">{value} {value === 1 ? "person" : "people"}</output>
      <button type="button" onClick={() => onChange(Math.min(20, value + 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="More people"><Plus size={14} /></button>
    </div>
  );
}

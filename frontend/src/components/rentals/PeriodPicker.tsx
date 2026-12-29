"use client";
import { CalendarClock } from "lucide-react";
import { addHours, duration, hoursBetween } from "@/lib/rentals";
import { clockAt, localNow } from "@/lib/local-time";

export type Period = { start: string; end: string };

/** Pick-up and return times, always as the clock at the shop shows them. */
export function PeriodPicker({ value, onChange, zone, place }: { value: Period; onChange: (p: Period) => void; zone?: string; place?: string }) {
  const min = localNow(zone, 30);
  const there = clockAt(zone);
  const h = hoursBetween(value.start, value.end);
  const setStart = (start: string) => {
    // keep the same length when the pick-up moves; fall back to 9 hours
    const len = Number.isFinite(h) && h > 0 ? h : 9;
    const end = start && addHours(start, len);
    onChange({ start, end: start ? end : value.end });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="field min-w-0 flex-1 basis-44 text-sm">Pick-up
        <input type="datetime-local" className="input w-full min-w-0 py-2.5 text-sm" value={value.start} min={min} step={900} required
          onChange={(e) => setStart(e.target.value)} />
      </label>
      <label className="field min-w-0 flex-1 basis-44 text-sm">Return
        <input type="datetime-local" className="input w-full min-w-0 py-2.5 text-sm" value={value.end} min={value.start || min} step={900} required
          onChange={(e) => onChange({ ...value, end: e.target.value })} />
      </label>
      <p className="flex basis-full items-center gap-1.5 text-sm text-ink-muted sm:basis-auto sm:pb-3" aria-live="polite">
        <CalendarClock size={15} className="text-navy" />
        {h > 0 ? duration(h) : <span className="text-danger">Return must be after pick-up</span>}
        <span className="text-xs">· Local time {place ? `in ${place}` : "at the shop"}{there && ` (${there} there now)`}</span>
      </p>
    </div>
  );
}

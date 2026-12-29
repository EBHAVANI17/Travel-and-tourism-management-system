"use client";
import { CalendarClock } from "lucide-react";
import { duration, hoursBetween, istLocal } from "@/lib/rentals";

export type Period = { start: string; end: string };

/** Pick-up and return times, entered in Indian time (IST). */
export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const min = istLocal(new Date(Date.now() + 30 * 60000));
  const h = hoursBetween(value.start, value.end);
  const setStart = (start: string) => {
    // keep the same length when the pick-up moves; fall back to 9 hours
    const len = Number.isFinite(h) && h > 0 ? h : 9;
    const end = istLocal(new Date(new Date(`${start}:00+05:30`).getTime() + len * 3600000));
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
        <span className="text-xs">· India time, where our shops are</span>
      </p>
    </div>
  );
}

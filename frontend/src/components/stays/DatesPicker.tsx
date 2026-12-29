"use client";
import { Moon } from "lucide-react";
import { addDays, nightsBetween, type StayDates } from "@/lib/stays";
import { localToday } from "@/lib/local-time";

/** Check-in and check-out dates; moving check-in keeps the number of nights. */
export function DatesPicker({ value, onChange, zone }: { value: StayDates; onChange: (d: StayDates) => void; zone?: string }) {
  const today = localToday(zone);
  const n = nightsBetween(value.checkIn, value.checkOut);
  const setIn = (checkIn: string) => {
    if (!checkIn) return;
    onChange({ checkIn, checkOut: addDays(checkIn, n > 0 ? n : 1) });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="field min-w-0 flex-1 basis-36 text-sm">Check-in
        <input type="date" className="input w-full min-w-0 py-2.5 text-sm" value={value.checkIn} min={today} max={addDays(today, 365)} required
          onChange={(e) => setIn(e.target.value)} />
      </label>
      <label className="field min-w-0 flex-1 basis-36 text-sm">Check-out
        <input type="date" className="input w-full min-w-0 py-2.5 text-sm" value={value.checkOut} min={addDays(value.checkIn, 1)} max={addDays(value.checkIn, 30)} required
          onChange={(e) => e.target.value && onChange({ ...value, checkOut: e.target.value })} />
      </label>
      <p className="flex basis-full items-center gap-1.5 text-sm text-ink-muted sm:basis-auto sm:pb-3" aria-live="polite">
        <Moon size={15} className="text-navy" />
        {n > 0 ? `${n} night${n === 1 ? "" : "s"}` : <span className="text-danger">Check-out must be after check-in</span>}
      </p>
    </div>
  );
}

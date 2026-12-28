"use client";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Check } from "lucide-react";

const items = ["Photo ID (Aadhaar / passport)", "Phone, charger & power bank", "Personal medicines & first-aid kit", "Sunscreen, sunglasses, hat",
  "Light layers + one warm jacket", "Comfortable walking shoes", "Reusable water bottle", "Offline copy of your booking"];

/** Packing checklist remembered on this device. */
export function PackingList() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem("travvy:packing") ?? "[]")); } catch { /* ignore */ } }, []);
  const toggle = (i: string) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(next);
    try { localStorage.setItem("travvy:packing", JSON.stringify(next)); } catch { /* ignore */ }
  };
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((i) => {
          const on = done.includes(i);
          return (
            <button key={i} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i)}
              className={clsx("flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition", on ? "border-navy/30 bg-navy-wash text-ink-muted line-through" : "border-line bg-paper hover:border-navy/40")}>
              <span className={clsx("grid h-5 w-5 shrink-0 place-items-center rounded-md border", on ? "border-navy bg-navy text-paper" : "border-line")}>{on && <Check size={13} />}</span>{i}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-muted">{done.length}/{items.length} packed · saved on this device</p>
    </div>
  );
}

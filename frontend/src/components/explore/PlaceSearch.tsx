"use client";
import { useEffect, useId, useRef, useState } from "react";
import clsx from "clsx";
import { Building, Loader2, LocateFixed, MapPin } from "lucide-react";
import { api } from "@/lib/api";
import type { Spot } from "@/lib/types";
import type { Origin } from "@/lib/explore";

/** Type-ahead for any city in the world or one of our landmarks. Optionally offers "My location" first. */
export function PlaceSearch({ label, value, onPick, onLocate, onText, placeholder = "City or landmark, anywhere", className, inputClassName, icon = true }: {
  label: string; value: string; onPick: (o: Origin) => void; onLocate?: () => void; onText?: () => void;
  placeholder?: string; className?: string; inputClassName: string; icon?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const typed = useRef(false);

  useEffect(() => { setText(value); typed.current = false; }, [value]);
  useEffect(() => {
    if (!typed.current || text.trim().length < 2) { setSpots([]); setBusy(false); return; }
    let cancelled = false;
    setBusy(true); setFailed(false);
    const t = setTimeout(() => {
      api<Spot[]>(`/explore/search?q=${encodeURIComponent(text.trim())}`)
        .then((r) => { if (!cancelled) { setSpots(r); setActive(r.length ? (onLocate ? 1 : 0) : -1); } })
        .catch(() => { if (!cancelled) { setSpots([]); setFailed(true); } })
        .finally(() => { if (!cancelled) setBusy(false); });
    }, 200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const rows = [...(onLocate ? [null] : []), ...spots]; // null is "My location"
  const choose = (s: Spot | null) => {
    setOpen(false); typed.current = false;
    if (!s) { setText("My location"); onLocate?.(); return; }
    setText(s.name);
    onPick({ lat: s.lat, lng: s.lng, label: s.name });
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); setOpen(true);
      if (rows.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length);
    }
    if (e.key === "Enter" && open && active >= 0 && active < rows.length) { e.preventDefault(); choose(rows[active]); }
  };
  const ready = typed.current && text.trim().length >= 2 && !busy;

  return (
    <div ref={box} className={clsx("relative", className)}>
      {icon && <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-navy" aria-hidden />}
      <input className={inputClassName} value={text} placeholder={placeholder} aria-label={label} autoComplete="off" spellCheck={false} maxLength={80}
        role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={open && active >= 0 && active < rows.length ? `${id}-${active}` : undefined}
        onFocus={(e) => { e.target.select(); setOpen(true); }} onKeyDown={key}
        onChange={(e) => { typed.current = true; setText(e.target.value); setOpen(true); onText?.(); }} />
      {busy && <Loader2 size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-ink-muted" aria-hidden />}
      {open && (rows.length > 0 || ready || failed) && (
        <div className="absolute left-0 top-full z-50 mt-2 max-h-80 w-full min-w-[280px] overflow-y-auto rounded-3xl border border-line bg-paper p-2 shadow-lift">
          <ul id={`${id}-list`} role="listbox" aria-label={label}>
            {rows.map((s, i) => {
              const Icon = !s ? LocateFixed : s.kind === "CITY" ? Building : MapPin;
              return (
                <li key={s ? `${s.name}-${s.lat}-${s.lng}` : "me"} id={`${id}-${i}`} role="option" aria-selected={i === active}
                  onPointerMove={() => setActive(i)} onClick={(e) => { e.preventDefault(); choose(s); }}
                  className={clsx("flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left", i === active && "bg-navy-wash")}>
                  <Icon size={17} strokeWidth={1.6} className="shrink-0 text-navy" aria-hidden />
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{s ? s.name : "My location"}</span>
                    {s && <span className="block truncate text-xs text-ink-muted">{s.area}</span>}</span>
                </li>
              );
            })}
          </ul>
          {failed ? <p role="alert" className="px-3 py-2 text-sm text-danger">Search isn&rsquo;t working right now. Please try again.</p>
            : ready && spots.length === 0 && <p className="px-3 py-2 text-sm text-ink-muted">No match. Try the nearest bigger town.</p>}
        </div>
      )}
    </div>
  );
}

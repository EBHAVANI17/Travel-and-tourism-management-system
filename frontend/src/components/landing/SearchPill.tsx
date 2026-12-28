"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { BedDouble, Bike, CalendarDays, Compass, Loader2, MapPin, Navigation, Search, Users, X, type LucideIcon } from "lucide-react";
import type { StartPoint } from "@/lib/types";
import { saveOrigin, type Origin } from "@/lib/explore";
import { addDays, indiaToday, saveDates } from "@/lib/stays";
import { savePeriod } from "@/lib/rentals";
import { useMyLocation } from "../explore/OriginPicker";

type Tab = "packages" | "stays" | "rentals" | "nearby";
const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "packages", label: "Packages", icon: Compass },
  { id: "stays", label: "Stays", icon: BedDouble },
  { id: "rentals", label: "Rentals", icon: Bike },
  { id: "nearby", label: "Nearby", icon: Navigation },
];
const ME = "me";

/** The search on the home page: a pill on wide screens, one field that opens a full-screen form on phones. */
export function SearchPill({ startPoints }: { startPoints: StartPoint[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("packages");
  const [q, setQ] = useState("");
  const [place, setPlace] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [people, setPeople] = useState(2);
  const [today, setToday] = useState(""); // after mount, so server and browser render the same
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => setToday(indiaToday()), []);

  const go = (o: Origin) => {
    saveOrigin(o);
    if (tab === "stays" && from) saveDates({ checkIn: from, checkOut: to || addDays(from, 1) });
    if (tab === "rentals" && from) savePeriod({ start: `${from}T09:00`, end: `${to || from}T18:00` });
    router.push(tab === "nearby" ? `/explore?people=${people}` : tab === "stays" ? `/stays?guests=${people}` : "/rentals");
  };
  const { locate, busy, error } = useMyLocation(go);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "packages") {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (from) p.set("date", from);
      if (people !== 2 || from) p.set("people", String(people));
      router.push(`/packages${p.size ? `?${p}` : ""}`);
      return;
    }
    if (place === ME) { locate(); return; }
    const s = startPoints.find((x) => String(x.id) === place);
    if (s) go({ lat: s.lat, lng: s.lng, label: s.name, startId: s.id });
  };

  // full-screen form on phones: Escape closes, focus stays inside, the page behind doesn't scroll
  useEffect(() => {
    if (!open) return;
    const back = trigger.current;
    document.body.style.overflow = "hidden";
    sheet.current?.querySelector<HTMLElement>("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !sheet.current) return;
      const f = Array.from(sheet.current.querySelectorAll<HTMLElement>("button, input, select"));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", key); back?.focus(); };
  }, [open]);

  const range = tab === "stays" || tab === "rentals";
  const minTo = from ? (tab === "stays" ? addDays(from, 1) : from) : today;
  const setStart = (v: string) => {
    setFrom(v);
    if (to && v && to < (tab === "stays" ? addDays(v, 1) : v)) setTo("");
  };
  const pickTab = (t: Tab) => { setTab(t); if (t === "stays" && from && to && to <= from) setTo(""); };

  const tabs = (
    <div role="tablist" aria-label="What are you looking for?" className="flex gap-1">
      {TABS.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => pickTab(t.id)}
          className={clsx("inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition sm:px-5",
            tab === t.id ? "bg-navy text-paper" : "text-ink-soft hover:bg-navy-wash")}>
          <t.icon size={16} strokeWidth={1.7} className="hidden min-[400px]:block" />{t.label}
        </button>
      ))}
    </div>
  );

  const fields = (
    <>
      {tab === "packages" ? (
        <Field icon={MapPin} label="Destination">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Goa, Kerala, Rajasthan..." aria-label="Destination" className={CONTROL} />
        </Field>
      ) : (
        <Field icon={MapPin} label={tab === "nearby" ? "Starting from" : tab === "stays" ? "Stay near" : "Pick up near"}>
          <select required value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Place" className={clsx(CONTROL, "cursor-pointer")}>
            <option value="" disabled>Choose a place</option>
            <option value={ME}>My location</option>
            {Array.from(new Set(startPoints.map((s) => s.city))).map((c) => (
              <optgroup key={c} label={c}>{startPoints.filter((s) => s.city === c).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
            ))}
          </select>
        </Field>
      )}
      {tab !== "nearby" && (
        <Field icon={CalendarDays} label={tab === "packages" ? "Travel date" : tab === "stays" ? "Check-in" : "Pick-up"}>
          <input type="date" min={today} value={from} onChange={(e) => setStart(e.target.value)} aria-label={tab === "packages" ? "Travel date" : "From date"} className={CONTROL} />
        </Field>
      )}
      {range && (
        <Field icon={CalendarDays} label={tab === "stays" ? "Check-out" : "Return"}>
          <input type="date" min={minTo} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" className={CONTROL} />
        </Field>
      )}
      {tab !== "rentals" && (
        <Field icon={Users} label={tab === "stays" ? "Guests" : "Travellers"}>
          <select value={people} onChange={(e) => setPeople(Number(e.target.value))} aria-label="Travellers" className={clsx(CONTROL, "cursor-pointer")}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? "person" : "people"}</option>)}
          </select>
        </Field>
      )}
    </>
  );
  const button = <button disabled={busy} className="btn-orange min-h-[52px] shrink-0 px-8 text-[15px]">{busy ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />} Search</button>;
  const problem = error && <p role="alert" className="rounded-2xl bg-paper px-4 py-2.5 text-sm text-danger shadow-soft">{error}</p>;

  return (
    <>
      <div className="hidden lg:block">
        <div className="mb-3 inline-block rounded-full bg-paper/90 p-1 shadow-soft backdrop-blur">{tabs}</div>
        <form role="search" onSubmit={submit} className="flex items-center rounded-full border border-line bg-paper p-2.5 pl-4 shadow-lift [&>label+label]:border-l [&>label+label]:border-line">
          {fields}{button}
        </form>
        <div className="mt-2">{problem}</div>
      </div>

      <button ref={trigger} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="flex w-full items-center gap-3 rounded-full border border-line bg-paper p-2 pl-5 text-left shadow-lift lg:hidden">
        <span className="min-w-0 flex-1"><strong className="block text-[15px]">Where to?</strong><span className="block truncate text-sm text-ink-muted">Packages, stays, rentals, nearby</span></span>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-orange text-ink"><Search size={20} /></span>
      </button>
      {open && createPortal(
        <div ref={sheet} role="dialog" aria-modal="true" aria-label="Plan your search" className="fixed inset-0 z-[70] overflow-y-auto bg-cream p-5 lg:hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl">Where to?</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-paper"><X size={20} /></button>
          </div>
          <div className="-mx-5 mt-5 overflow-x-auto px-5">{tabs}</div>
          <form role="search" onSubmit={submit} className="mt-5 grid gap-3 [&>label]:rounded-3xl [&>label]:border [&>label]:border-line [&>label]:bg-paper [&>label]:py-3">
            {fields}{problem}{button}
          </form>
        </div>, document.body)}
    </>
  );
}

const CONTROL = "w-full min-w-0 truncate bg-transparent py-0.5 text-base font-medium text-ink outline-none placeholder:font-normal placeholder:text-ink-muted lg:text-[15px]";

function Field({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-3 px-4 focus-within:[&_svg]:text-orange">
      <Icon size={20} strokeWidth={1.5} className="shrink-0 text-ink transition" aria-hidden />
      <span className="min-w-0 flex-1"><span className="block text-[13px] text-ink-muted">{label}</span>{children}</span>
    </label>
  );
}

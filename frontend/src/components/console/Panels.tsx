"use client";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import clsx from "clsx";
import { inr } from "@/lib/format";
import { localToday } from "@/lib/local-time";
import type { BookingStatus } from "@/lib/types";
import { StatusBadge } from "../StatusBadge";

export interface Kpi { icon: LucideIcon; label: string; value: React.ReactNode; alert?: boolean }

/** A row of key numbers. `alert` marks one that needs someone to act. */
export function Kpis({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {items.map((k) => (
        <div key={k.label} className="card flex flex-col gap-3 p-4 sm:p-5">
          <p className="flex items-center justify-between gap-2 text-sm text-ink-muted">{k.label}
            <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink", k.alert ? "bg-peach" : "bg-mist")}><k.icon size={17} strokeWidth={1.7} aria-hidden /></span></p>
          <p className="mt-auto text-2xl font-semibold tracking-tight sm:text-3xl">{k.value}</p>
        </div>
      ))}
    </div>
  );
}

/** One booking, in the shape these panels need. `day` is its first day, YYYY-MM-DD. */
export interface Row { key: string; day: string; total: number; status: BookingStatus; who: string; what: string }

const short = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const monthName = (m: string, style: "short" | "long") => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", month: style, ...(style === "long" && { year: "numeric" }) });

/** What bookings are worth by month, and who comes next. */
export function Outlook({ rows }: { rows: Row[] }) {
  const [today, setToday] = useState("");
  const [on, setOn] = useState<number | null>(null);
  useEffect(() => setToday(localToday()), []);
  if (!today) return <div className="h-72" aria-hidden />;

  const [y, m] = today.split("-").map(Number);
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m - 4 + i, 1)).toISOString().slice(0, 7));
  const sums = months.map((k) => rows.filter((r) => r.day.startsWith(k) && (r.status === "CONFIRMED" || r.status === "COMPLETED")).reduce((a, r) => a + Number(r.total), 0));
  const max = Math.max(...sums), now = 3, shown = on ?? now;
  const next = rows.filter((r) => r.day >= today && (r.status === "PENDING" || r.status === "CONFIRMED")).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 4);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="card p-5 sm:p-6" aria-label="Booking value by month">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="text-xl">Booking value</h2>
          <p className="text-sm text-ink-muted" aria-hidden>{monthName(months[shown], "long")} <strong className="ml-1 text-lg font-semibold text-ink">{inr(sums[shown])}</strong></p>
        </div>
        <p className="mt-0.5 text-sm text-ink-muted">Confirmed and completed, by start month</p>
        <div className="mt-6 grid h-40 grid-cols-6 border-b border-line" aria-hidden onPointerLeave={() => setOn(null)}>
          {sums.map((v, i) => (
            <div key={months[i]} className="flex h-full cursor-default flex-col items-center justify-end gap-1.5" onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)}>
              {(i === shown || v === max) && v > 0 && <span className="text-xs font-medium text-ink-soft">₹{short.format(v)}</span>}
              <span className={clsx("w-6 rounded-t bg-navy transition-opacity", on != null && on !== i && "opacity-40")} style={{ height: max ? `${(v / max) * 82}%` : 0 }} />
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-6 text-center text-xs" aria-hidden>{months.map((k, i) => <span key={k} className={i === now ? "font-semibold text-ink" : "text-ink-muted"}>{monthName(k, "short")}</span>)}</div>
        <table className="sr-only"><caption>Booking value by month</caption><tbody>{months.map((k, i) => <tr key={k}><th scope="row">{monthName(k, "long")}</th><td>{inr(sums[i])}</td></tr>)}</tbody></table>
      </section>
      <section className="card p-5 sm:p-6" aria-label="Next up">
        <h2 className="text-xl">Next up</h2>
        {next.length === 0 ? <p className="mt-3 text-sm text-ink-muted">Nothing coming up yet.</p> : (
          <ul className="mt-3 grid grid-cols-1">
            {next.map((r) => (
              <li key={r.key} className="flex items-center gap-3.5 border-t border-line py-2.5 first:border-0">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-navy-wash text-center leading-none"><span><span className="block text-base font-semibold">{Number(r.day.slice(8))}</span><span className="text-[11px] text-ink-soft">{monthName(r.day.slice(0, 7), "short")}</span></span></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.who}</span><span className="block truncate text-xs text-ink-muted">{r.what}</span></span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const LABEL: Record<BookingStatus, string> = { PENDING: "New", CONFIRMED: "Confirmed", COMPLETED: "Completed", CANCELLED: "Cancelled" };

/** Status filter above a bookings table. */
export function StatusFilter({ rows, value, onChange }: { rows: { status: BookingStatus }[]; value: BookingStatus | null; onChange: (s: BookingStatus | null) => void }) {
  const chip = (s: BookingStatus | null, label: string, n: number) => (
    <button key={label} type="button" aria-pressed={value === s} onClick={() => onChange(s)} className={clsx("chip min-h-10 whitespace-nowrap", value === s && "chip-active")}>{label} <span className="opacity-70">{n}</span></button>
  );
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Show bookings">
      {chip(null, "All", rows.length)}
      {(Object.keys(LABEL) as BookingStatus[]).map((s) => chip(s, LABEL[s], rows.filter((r) => r.status === s).length))}
    </div>
  );
}

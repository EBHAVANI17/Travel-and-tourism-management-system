import Link from "next/link";
import { ArrowLeft, Check, XCircle, type LucideIcon } from "lucide-react";
import clsx from "clsx";
import { PHOTO } from "@/lib/photos";
import type { BookingStatus } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Cover } from "./Cover";

export interface Fact { icon: LucideIcon; label: string; value: React.ReactNode; wide?: boolean; }

export function BookingNotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-xl p-10 text-center">
      <h1 className="text-2xl font-semibold">Booking not found</h1>
      <Link href="/trips" className="btn-primary mt-6">Go to My trips</Link>
    </div>
  );
}

/** The page of one booking: photo, progress, facts and advice, with the price and actions beside them. */
export function BookingLayout({ isNew, title, reference, status, image, icon, steps, started, facts, next, price, actions }: {
  isNew: boolean; title: string; reference: string; status: BookingStatus; image?: string | null; icon: LucideIcon;
  /** names of the third and fourth step, such as "Your stay" and "Checked out" */
  steps: [string, string]; started: boolean; facts: Fact[]; next: React.ReactNode[]; price: React.ReactNode; actions: React.ReactNode;
}) {
  const at = status === "COMPLETED" ? 3 : status === "CONFIRMED" ? (started ? 2 : 1) : 0;
  return (
    <>
      <Link href="/trips" className="no-print inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline"><ArrowLeft size={16} /> My trips</Link>
      <div className="relative mt-2 flex min-h-[17rem] items-end overflow-hidden rounded-4xl bg-navy text-paper shadow-soft sm:min-h-[21rem]">
        <Cover src={image || PHOTO.sunsetBeach} icon={icon} width={1600} />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/45 to-navy/5" />
        <div className="relative flex w-full flex-wrap items-end gap-5 p-6 sm:p-10">
          {isNew && (
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-orange text-ink" aria-hidden>
              <svg viewBox="0 0 52 52" className="h-11 w-11"><path className="draw" d="M13 27 l9 9 l18 -20" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          )}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2.5 text-sm font-semibold"><span>{reference}</span> <span className="rounded-full bg-paper"><StatusBadge status={status} /></span></p>
            <h1 className="mt-2 max-w-3xl text-[2.1rem] leading-[1.1] sm:text-5xl">{title}</h1>
          </div>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-6">
          {status === "CANCELLED" ? (
            <p className="card flex items-center gap-3 p-5 font-semibold"><XCircle size={20} className="text-danger" /> This booking was cancelled.</p>
          ) : (
            <ol className="card grid grid-cols-4 p-5 sm:p-7" aria-label="Progress">
              {["Requested", "Confirmed", ...steps].map((l, i) => (
                <li key={l} aria-current={i === at ? "step" : undefined} className="relative grid justify-items-center gap-2.5 text-center">
                  {i > 0 && <span aria-hidden className={clsx("absolute right-1/2 top-[15px] h-0.5 w-full", i <= at ? "bg-navy" : "bg-line")} />}
                  <span className={clsx("relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold", i < at || at === 3 ? "bg-navy text-paper" : i === at ? "bg-orange text-ink ring-4 ring-orange/20" : "border border-line bg-paper text-ink-muted")}>
                    {i < at || at === 3 ? <Check size={15} /> : i + 1}</span>
                  <span className={clsx("text-xs sm:text-sm", i <= at ? "font-semibold" : "text-ink-muted")}>{l}</span>
                </li>
              ))}
            </ol>
          )}
          <dl className="card grid gap-x-8 gap-y-6 p-6 sm:grid-cols-2 sm:p-8">
            {facts.map((f) => (
              <div key={f.label} className={clsx("flex gap-3.5", f.wide && "sm:col-span-2")}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peach-wash"><f.icon size={18} aria-hidden /></span>
                <div className="min-w-0"><dt className="text-sm text-ink-muted">{f.label}</dt><dd className="break-words font-semibold">{f.value}</dd></div>
              </div>
            ))}
          </dl>
          {(status === "PENDING" || status === "CONFIRMED") && (
            <div className="rounded-3xl bg-peach-wash p-6 sm:p-8">
              <h2 className="text-xl font-semibold">What happens next</h2>
              <ol className="mt-4 grid gap-3.5">
                {next.map((n, i) => (
                  <li key={i} className="flex gap-3 text-[15px] text-ink-soft"><span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-peach text-xs font-bold text-ink">{i + 1}</span><span>{n}</span></li>
                ))}
              </ol>
            </div>
          )}
        </div>
        <aside className="card order-first p-6 lg:sticky lg:top-24 lg:order-none">
          {price}
          <div className="no-print mt-6 grid gap-2.5">{actions}</div>
        </aside>
      </div>
    </>
  );
}

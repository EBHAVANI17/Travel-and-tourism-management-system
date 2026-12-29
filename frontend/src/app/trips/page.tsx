"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, Navigation } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { img, inr } from "@/lib/format";
import { PHOTO } from "@/lib/photos";
import type { Booking, RentalBooking, StayBooking } from "@/lib/types";
import { countdown, dayOf, fromPackage, fromRental, fromStay, monthOf, tabOf, weekdayOf, type TripItem, type TripTab } from "@/lib/my-trips";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentChip } from "@/components/PaymentChip";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { Reveal } from "@/components/Motion";
import { useApiData } from "@/components/useApiData";
import { Cover } from "@/components/trips/Cover";

const IDEAS = [
  { href: "/packages", title: "Plan a trip", text: "Packages with stays, transfers and a guide.", photo: PHOTO.santorini },
  { href: "/stays", title: "Find a stay", text: "Hotels, homestays and hostels.", photo: PHOTO.pool },
  { href: "/rentals", title: "Rent a ride", text: "Scooters, bikes and cars near you.", photo: PHOTO.roadTrip },
];
const EMPTY: Record<TripTab, [string, string]> = {
  upcoming: ["Where to next?", "You have nothing booked yet. Start with one of these."],
  past: ["No past trips yet", "Trips, stays and rentals move here once they're over."],
  cancelled: ["Nothing cancelled", "Bookings you or a partner cancel are listed here."],
};

export default function TripsPage() {
  const { user } = useAuth();
  const packages = useApiData<Booking[]>("/bookings");
  const rentals = useApiData<RentalBooking[]>("/rentals/bookings");
  const stays = useApiData<StayBooking[]>("/stays/bookings");
  const [tab, setTab] = useState<TripTab>("upcoming");
  // a booking you just cancelled stays where it was, so you see what happened to it
  const [kept, setKept] = useState<Record<string, TripTab>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  const error = packages.error ?? rentals.error ?? stays.error;
  const loading = !error && !(packages.data && rentals.data && stays.data);
  const all = [...(packages.data ?? []).map(fromPackage), ...(stays.data ?? []).map(fromStay), ...(rentals.data ?? []).map(fromRental)];
  const where = (t: TripItem) => kept[t.key] ?? tabOf(t);
  const count = (k: TripTab) => all.filter((t) => where(t) === k).length;
  const shown = all.filter((t) => where(t) === tab).sort((a, b) => (tab === "upcoming" ? 1 : -1) * a.day.localeCompare(b.day));
  const hero = tab === "upcoming" ? shown.find((t) => t.status !== "CANCELLED") : undefined;
  const months = new Map<string, TripItem[]>();
  shown.filter((t) => t !== hero).forEach((t) => months.set(monthOf(t.day), [...(months.get(monthOf(t.day)) ?? []), t]));

  async function cancel(t: TripItem) {
    if (!window.confirm(`Cancel ${t.word.toLowerCase()} ${t.reference}? This can't be undone.`)) return;
    try {
      await api(t.cancelPath, { method: "POST" });
      setKept({ ...kept, [t.key]: tab });
      await (t.word === "Stay" ? stays : t.word === "Rental" ? rentals : packages).reload();
      setMsg({ ok: `${t.word} ${t.reference} was cancelled.` });
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  return (
    <>
      <PageHeader eyebrow={user ? `Hi ${user.fullName.split(" ")[0]}` : "My trips"} title={<>My <em>trips</em></>}
        text="Every trip, stay and ride you've booked, in the order you'll need them." />
      <section className="container mt-8 grid gap-6">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? error?.message}</Alert>
        {loading ? <Loading /> : <>
          <div className="flex gap-1 overflow-x-auto rounded-full bg-paper p-1 shadow-soft sm:w-fit" role="tablist" aria-label="Bookings">
            {([["upcoming", "Upcoming"], ["past", "Past"], ["cancelled", "Cancelled"]] as const).map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={clsx("min-h-11 flex-1 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition", tab === k ? "bg-ink text-paper" : "text-ink-muted hover:text-ink")}>
                {label} <span className="ml-1 opacity-70">{count(k)}</span></button>
            ))}
          </div>

          {hero && <NextTrip t={hero} onCancel={cancel} />}

          {Array.from(months).map(([month, items]) => (
            <div key={month}>
              <h2 className="mb-3 mt-4 text-2xl">{month}</h2>
              <div className="grid gap-4">{items.map((t, i) => <Reveal key={t.key} delay={Math.min(i, 5) * 0.05}><Row t={t} onCancel={cancel} /></Reveal>)}</div>
            </div>
          ))}

          {shown.length === 0 && !error && (
            <div className="py-6">
              <h2 className="text-3xl">{EMPTY[tab][0]}</h2>
              <p className="mt-2 text-ink-soft">{EMPTY[tab][1]}</p>
              {tab === "upcoming" && (
                <div className="mt-6 grid gap-5 sm:grid-cols-3">
                  {IDEAS.map((x) => (
                    <Link key={x.href} href={x.href} className="group relative flex h-64 items-end overflow-hidden rounded-4xl text-paper">
                      <Image src={img(x.photo, 800)} alt="" fill sizes="(max-width: 640px) 100vw, 400px" className="object-cover transition duration-700 group-hover:scale-105" />
                      <span className="absolute inset-0 bg-gradient-to-t from-navy/85 to-transparent" />
                      <span className="relative p-6"><span className="flex items-center gap-2 font-display text-2xl">{x.title} <ArrowRight size={18} className="transition group-hover:translate-x-1" /></span><span className="text-sm">{x.text}</span></span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </>}
      </section>
    </>
  );
}

function NextTrip({ t, onCancel }: { t: TripItem; onCancel: (t: TripItem) => void }) {
  return (
    <article className="relative flex min-h-[23rem] items-end overflow-hidden rounded-4xl bg-navy text-paper shadow-soft">
      <Cover src={t.image || t.scene || PHOTO.sunsetBeach} icon={t.icon} width={1600} />
      <div className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/50 to-navy/5" />
      <div className="relative w-full p-6 sm:p-10">
        <p className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-orange px-3.5 py-1.5 text-sm font-bold text-ink">{countdown(t.day)}</span>
          <span className="rounded-full bg-paper"><StatusBadge status={t.status} /></span><PaymentChip payment={t.payment} />
        </p>
        <h2 className="mt-4 max-w-3xl text-[2.1rem] leading-[1.1] sm:text-5xl"><Link href={t.href} className="underline-offset-8 hover:underline">{t.title}</Link></h2>
        <p className="mt-3 flex items-start gap-2"><CalendarDays size={17} aria-hidden className="mt-1 shrink-0" /> {t.dates}</p>
        <p className="mt-1 text-sm text-paper/85">{t.detail} · {inr(t.total)} · {t.reference}</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link href={t.href} className="btn-orange">Details <ArrowRight size={16} /></Link>
          {t.directions && <a href={t.directions} target="_blank" rel="noopener noreferrer" className="btn border border-paper/40 hover:bg-paper/10"><Navigation size={16} /> Directions <ArrowUpRight size={14} /></a>}
          {t.cancellable && <button onClick={() => onCancel(t)} className="btn hover:bg-paper/10">Cancel</button>}
        </div>
      </div>
    </article>
  );
}

function Row({ t, onCancel }: { t: TripItem; onCancel: (t: TripItem) => void }) {
  return (
    <article className="card group grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-3 transition hover:shadow-lift sm:grid-cols-[56px_150px_minmax(0,1fr)_auto] sm:gap-x-6 sm:p-4">
      <p className="hidden text-center sm:block"><span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">{weekdayOf(t.day)}</span><span className="font-display text-4xl leading-tight">{dayOf(t.day)}</span></p>
      <div className={clsx("relative h-[88px] overflow-hidden rounded-2xl sm:h-28", t.status === "CANCELLED" && "opacity-60 grayscale")}><Cover src={t.image} icon={t.icon} width={400} /></div>
      <div className="min-w-0">
        <h3 className="text-lg font-semibold leading-snug"><Link href={t.href} className="underline-offset-4 hover:underline">{t.title}</Link></h3>
        <p className="mt-0.5 text-sm">{t.dates}</p>
        <p className="mt-0.5 text-sm text-ink-muted">{t.detail}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{t.reference}</p>
      </div>
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <p className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><StatusBadge status={t.status} /><PaymentChip payment={t.payment} /><span className="ml-auto text-lg font-semibold">{inr(t.total)}</span></p>
        <div className="flex w-full gap-2 sm:w-auto">
          {t.cancellable && <button onClick={() => onCancel(t)} className="btn flex-1 px-4 py-2 text-danger hover:bg-danger/5">Cancel</button>}
          <Link href={t.href} className="btn-ghost flex-1 px-4 py-2">Details</Link>
        </div>
      </div>
    </article>
  );
}

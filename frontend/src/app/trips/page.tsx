"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { date, img, inr } from "@/lib/format";
import type { Booking, RentalBooking, StayBooking } from "@/lib/types";
import { KIND, day } from "@/lib/stays";
import { VEHICLE } from "@/lib/rentals";
import { when } from "@/lib/local-time";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentChip } from "@/components/PaymentChip";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { Reveal } from "@/components/Motion";
import { useApiData } from "@/components/useApiData";

export default function TripsPage() {
  const { user } = useAuth();
  const { data, error, setData } = useApiData<Booking[]>("/bookings");
  const rentals = useApiData<RentalBooking[]>("/rentals/bookings");
  const stays = useApiData<StayBooking[]>("/stays/bookings");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function cancelStay(b: StayBooking) {
    if (!window.confirm(`Cancel stay ${b.reference}? This can't be undone.`)) return;
    try {
      const updated = await api<StayBooking>(`/stays/bookings/${b.id}/cancel`, { method: "POST" });
      stays.setData((stays.data ?? []).map((x) => (x.id === b.id ? updated : x)));
      setMsg({ ok: `Stay ${b.reference} was cancelled.` });
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  async function cancelRental(b: RentalBooking) {
    if (!window.confirm(`Cancel rental ${b.reference}? This can't be undone.`)) return;
    try {
      const updated = await api<RentalBooking>(`/rentals/bookings/${b.id}/cancel`, { method: "POST" });
      rentals.setData((rentals.data ?? []).map((x) => (x.id === b.id ? updated : x)));
      setMsg({ ok: `Rental ${b.reference} was cancelled.` });
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  async function cancel(b: Booking) {
    if (!window.confirm(`Cancel booking ${b.reference}? This can't be undone.`)) return;
    try {
      const updated = await api<Booking>(`/bookings/${b.id}/cancel`, { method: "POST" });
      setData((data ?? []).map((x) => (x.id === b.id ? updated : x)));
      setMsg({ ok: `Booking ${b.reference} was cancelled.` });
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  return (
    <>
      <PageHeader eyebrow={user ? `Hi ${user.fullName.split(" ")[0]}` : "My trips"} title={<>My <em>trips</em></>} />
      <section className="container mt-8 grid gap-4">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? error?.message}</Alert>
        {!data && !error && <Loading />}
        {data?.length === 0 && rentals.data?.length === 0 && stays.data?.length === 0 && (
          <div className="card p-12 text-center">
            <h2 className="text-xl font-semibold">No trips yet</h2>
            <p className="mt-2 text-ink-muted">Your next adventure is a few clicks away.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/packages" className="btn-primary">Explore packages <ArrowRight size={16} /></Link><Link href="/stays" className="btn-ghost">Find a stay</Link><Link href="/rentals" className="btn-ghost">Rent a scooter or car</Link></div>
          </div>
        )}
        {data?.map((b, i) => (
          <Reveal key={b.id} delay={i * 0.05}>
            <article className="card grid items-center gap-5 p-4 sm:grid-cols-[160px_1fr_auto]">
              <div className="relative h-36 overflow-hidden rounded-2xl sm:h-28"><Image src={img(b.imageUrl, 400)} alt="" fill sizes="160px" className="object-cover" /></div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{b.reference} · {b.location}</p>
                <h2 className="mt-1 text-lg font-semibold"><Link href={`/packages/${b.packageId}`} className="hover:text-navy">{b.packageName}</Link></h2>
                <p className="mt-1 text-sm text-ink-muted">{date(b.travelDate)} → {date(b.returnDate)} · {b.travelers} traveller{b.travelers === 1 ? "" : "s"} · {inr(b.totalAmount)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <StatusBadge status={b.status} />
                <PaymentChip payment={b.payment} />
                <Link href={`/trips/${b.id}`} className="btn-ghost py-2">Details</Link>
                {b.cancellable && <button onClick={() => cancel(b)} className="btn-danger py-2">Cancel</button>}
              </div>
            </article>
          </Reveal>
        ))}
        {!!stays.data?.length && <h2 className="mt-6 text-xl font-semibold">Stays</h2>}
        {stays.data?.map((b) => {
          const K = KIND[b.kind];
          return (
            <article key={`h${b.id}`} className="card grid items-center gap-5 p-4 sm:grid-cols-[64px_1fr_auto]">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-peach-wash text-navy"><K.icon size={26} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{b.reference} · {b.roomName}{b.rooms > 1 ? ` × ${b.rooms}` : ""}</p>
                <h3 className="mt-1 text-lg font-semibold"><Link href={`/stays/bookings/${b.id}`} className="hover:text-navy">{b.hotelName}</Link></h3>
                <p className="mt-1 text-sm text-ink-muted">{day(b.checkIn)} → {day(b.checkOut)} · {b.guests} guest{b.guests === 1 ? "" : "s"} · {inr(b.totalAmount)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <StatusBadge status={b.status} />
                <PaymentChip payment={b.payment} />
                <Link href={`/stays/bookings/${b.id}`} className="btn-ghost py-2">Details</Link>
                {b.cancellable && <button onClick={() => cancelStay(b)} className="btn-danger py-2">Cancel</button>}
              </div>
            </article>
          );
        })}
        {!!rentals.data?.length && <h2 className="mt-6 text-xl font-semibold">Vehicle rentals</h2>}
        {rentals.data?.map((b) => {
          const V = VEHICLE[b.type];
          return (
            <article key={`r${b.id}`} className="card grid items-center gap-5 p-4 sm:grid-cols-[64px_1fr_auto]">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-peach-wash text-navy"><V.icon size={26} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{b.reference} · {b.shopName}</p>
                <h3 className="mt-1 text-lg font-semibold"><Link href={`/rentals/bookings/${b.id}`} className="hover:text-navy">{b.model}{b.units > 1 ? ` × ${b.units}` : ""}</Link></h3>
                <p className="mt-1 text-sm text-ink-muted">{when(b.startAt, b.timeZone)} → {when(b.endAt, b.timeZone)} · {inr(b.totalAmount)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <StatusBadge status={b.status} />
                <PaymentChip payment={b.payment} />
                <Link href={`/rentals/bookings/${b.id}`} className="btn-ghost py-2">Details</Link>
                {b.cancellable && <button onClick={() => cancelRental(b)} className="btn-danger py-2">Cancel</button>}
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}

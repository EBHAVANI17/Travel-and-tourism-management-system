"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { date, img, inr } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { Reveal } from "@/components/Motion";
import { useApiData } from "@/components/useApiData";

export default function TripsPage() {
  const { user } = useAuth();
  const { data, error, setData } = useApiData<Booking[]>("/bookings");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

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
      <PageHeader eyebrow={user ? `Hi ${user.fullName.split(" ")[0]}` : "My trips"} title={<>My <span className="text-moss">trips</span></>} />
      <section className="container mt-8 grid gap-4">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? error?.message}</Alert>
        {!data && !error && <Loading />}
        {data?.length === 0 && (
          <div className="card p-12 text-center">
            <h2 className="text-xl font-semibold">No trips yet</h2>
            <p className="mt-2 text-ink-muted">Your next adventure is a few clicks away.</p>
            <Link href="/packages" className="btn-primary mt-6">Explore packages <ArrowRight size={16} /></Link>
          </div>
        )}
        {data?.map((b, i) => (
          <Reveal key={b.id} delay={i * 0.05}>
            <article className="card grid items-center gap-5 p-4 sm:grid-cols-[160px_1fr_auto]">
              <div className="relative h-36 overflow-hidden rounded-2xl sm:h-28"><Image src={img(b.imageUrl, 400)} alt="" fill sizes="160px" className="object-cover" /></div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{b.reference} · {b.location}</p>
                <h2 className="mt-1 text-lg font-semibold"><Link href={`/packages/${b.packageId}`} className="hover:text-moss">{b.packageName}</Link></h2>
                <p className="mt-1 text-sm text-ink-muted">{date(b.travelDate)} → {date(b.returnDate)} · {b.travelers} traveller{b.travelers === 1 ? "" : "s"} · {inr(b.totalAmount)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <StatusBadge status={b.status} />
                <Link href={`/trips/${b.id}`} className="btn-ghost py-2">Details</Link>
                {b.cancellable && <button onClick={() => cancel(b)} className="btn-danger py-2">Cancel</button>}
              </div>
            </article>
          </Reveal>
        ))}
      </section>
    </>
  );
}

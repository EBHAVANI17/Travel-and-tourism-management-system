"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { date, img, inr } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Loading } from "@/components/Loading";
import { useApiData } from "@/components/useApiData";
import { PaymentPanel } from "@/components/PaymentPanel";

function Confirmation({ id }: { id: string }) {
  const isNew = useSearchParams().get("new") === "1";
  const { data: b, error, reload } = useApiData<Booking>(/^\d+$/.test(id) ? `/bookings/${id}` : null);
  if (error || !/^\d+$/.test(id)) return (
    <div className="card mx-auto mt-10 max-w-xl p-10 text-center">
      <h1 className="text-2xl font-semibold">Booking not found</h1>
      <Link href="/trips" className="btn-primary mt-6">Go to My trips</Link>
    </div>
  );
  if (!b) return <Loading />;
  const rows: [string, string][] = [
    ["Trip", b.packageName], ["Dates", `${date(b.travelDate)} → ${date(b.returnDate)}`], ["Travellers", String(b.travelers)],
    ["Contact", b.contactPhone], ...(b.specialRequests ? [["Requests", b.specialRequests] as [string, string]] : []),
  ];
  return (
    <div className="card mx-auto mt-6 max-w-2xl p-8 text-center sm:p-12">
      {isNew && (
        <svg viewBox="0 0 52 52" className="mx-auto mb-4 h-20 w-20" aria-hidden>
          <circle className="draw" cx="26" cy="26" r="24" fill="none" stroke="#03233A" strokeWidth="3" />
          <path className="draw draw-late" d="M15 27 l7 7 l15 -16" fill="none" stroke="#03233A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <h1 className="text-3xl font-semibold">{isNew ? <>You&rsquo;re going to {b.location}!</> : b.packageName}</h1>
      <p className="mt-2 text-ink-muted">Reference <strong className="text-ink">{b.reference}</strong> · <StatusBadge status={b.status} /></p>
      <div className="relative mt-6 h-56 overflow-hidden rounded-3xl"><Image src={img(b.imageUrl, 1200)} alt="" fill sizes="700px" className="object-cover" /></div>
      <dl className="mt-6 text-left">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-3"><dt className="text-ink-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
        <div className="flex justify-between py-4"><dt className="text-ink-muted">Total{b.payment === "PAID" ? ", paid online" : ""}</dt><dd className="text-2xl font-semibold text-navy">{inr(b.totalAmount)}</dd></div>
      </dl>
      <PaymentPanel kind="PACKAGE" bookingId={b.id} amount={b.totalAmount} payment={b.payment} open={b.cancellable} onChange={reload} />
      <div className="mt-6" />
      <div className="rounded-3xl bg-peach-wash p-6 text-left">
        <h2 className="font-semibold">What happens next</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
          <li>The agency reviews your request and confirms your dates, usually within a few hours.</li>
          <li>The status changes to <strong>CONFIRMED</strong> in My trips.</li>
          <li>Read the <Link href="/guide" className="font-semibold text-navy">traveller guide</Link> for packing and safety tips.</li>
        </ol>
      </div>
      <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/trips" className="btn-primary">Go to My trips</Link>
        <button onClick={() => window.print()} className="btn-ghost">Print confirmation</button>
      </div>
    </div>
  );
}

export default function TripPage({ params }: { params: { id: string } }) {
  return <section className="container pt-28"><Suspense><Confirmation id={params.id} /></Suspense></section>;
}

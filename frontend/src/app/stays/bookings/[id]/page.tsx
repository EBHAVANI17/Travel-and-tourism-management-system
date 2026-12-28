"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowUpRight, Navigation, Phone } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { directionsUrl } from "@/lib/explore";
import { KIND, clock, day } from "@/lib/stays";
import type { StayBooking } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { useApiData } from "@/components/useApiData";
import { PaymentPanel } from "@/components/PaymentPanel";

function Confirmation({ id }: { id: string }) {
  const isNew = useSearchParams().get("new") === "1";
  const ok = /^\d+$/.test(id);
  const { data: b, error, setData, reload } = useApiData<StayBooking>(ok ? `/stays/bookings/${id}` : null);
  const [msg, setMsg] = useState("");
  if (error || !ok) return (
    <div className="card mx-auto mt-10 max-w-xl p-10 text-center">
      <h1 className="text-2xl font-semibold">Booking not found</h1>
      <Link href="/trips" className="btn-primary mt-6">Go to My trips</Link>
    </div>
  );
  if (!b) return <Loading />;
  const K = KIND[b.kind];

  async function cancel() {
    if (!b || !window.confirm(`Cancel stay ${b.reference}?`)) return;
    try { setData(await api<StayBooking>(`/stays/bookings/${b.id}/cancel`, { method: "POST" })); setMsg(""); }
    catch (e) { setMsg((e as Error).message); }
  }

  const rows: [string, string][] = [
    ["Stay", `${b.hotelName}, ${b.hotelAddress}`],
    ["Room", `${b.roomName}${b.rooms > 1 ? ` × ${b.rooms}` : ""}${b.breakfastIncluded ? " · breakfast included" : ""}`],
    ["Check-in", `${day(b.checkIn)}, from ${clock(b.hotelCheckIn)}`], ["Check-out", `${day(b.checkOut)}, by ${clock(b.hotelCheckOut)}`],
    ["Guests", `${b.guests} · ${b.nights} night${b.nights === 1 ? "" : "s"}`], ["Your phone", b.contactPhone],
    ...(b.notes ? [["Requests", b.notes] as [string, string]] : []),
  ];
  return (
    <div className="card mx-auto mt-6 max-w-2xl p-8 text-center sm:p-12">
      {isNew && (
        <svg viewBox="0 0 52 52" className="mx-auto mb-4 h-20 w-20" aria-hidden>
          <circle className="draw" cx="26" cy="26" r="24" fill="none" stroke="#03233A" strokeWidth="3" />
          <path className="draw draw-late" d="M15 27 l7 7 l15 -16" fill="none" stroke="#03233A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-peach-wash text-navy"><K.icon size={26} /></span>
      <h1 className="mt-4 text-3xl font-semibold">{isNew ? "Your stay is requested!" : b.hotelName}</h1>
      <p className="mt-2 text-ink-muted">Reference <strong className="text-ink">{b.reference}</strong> · <StatusBadge status={b.status} /></p>
      <dl className="mt-6 text-left">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-3"><dt className="text-ink-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
        <div className="flex justify-between py-4"><dt className="text-ink-muted">Total{b.payment === "PAID" ? ", paid online" : ", pay at check-in or online"}</dt><dd className="text-2xl font-semibold text-navy">{inr(b.totalAmount)}</dd></div>
      </dl>
      <PaymentPanel kind="STAY" bookingId={b.id} amount={b.totalAmount} payment={b.payment} open={b.cancellable} onChange={reload} />
      <div className="mt-6" />
      <div className="rounded-3xl bg-peach-wash p-6 text-left">
        <h2 className="font-semibold">What happens next</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
          <li>The property checks your request and confirms it, usually by phone. The status then changes to <strong>CONFIRMED</strong>.</li>
          <li>At check-in, every adult shows a photo ID (Aadhaar, passport or driving licence; passport and visa for foreign guests).</li>
          <li>You can cancel for free here until the day before check-in.</li>
        </ol>
      </div>
      <Alert>{msg}</Alert>
      <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
        <a href={directionsUrl(null, { lat: b.hotelLat, lng: b.hotelLng }, "CAB")} target="_blank" rel="noopener noreferrer" className="btn-primary"><Navigation size={16} /> Directions <ArrowUpRight size={14} /></a>
        <a href={`tel:${b.hotelPhone.replace(/\s/g, "")}`} className="btn-ghost"><Phone size={16} /> Call {b.hotelPhone}</a>
        <Link href="/trips" className="btn-ghost">My trips</Link>
        {b.cancellable && <button onClick={cancel} className="btn-danger">Cancel stay</button>}
      </div>
    </div>
  );
}

export default function StayBookingPage({ params }: { params: { id: string } }) {
  return <section className="container pt-28"><Suspense><Confirmation id={params.id} /></Suspense></section>;
}

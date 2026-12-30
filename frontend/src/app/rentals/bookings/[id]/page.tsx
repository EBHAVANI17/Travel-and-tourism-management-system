"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowUpRight, KeyRound, MapPin, MessageSquareText, Navigation, Phone, Printer, ShieldCheck, Undo2, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { directionsUrl } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { PHOTO } from "@/lib/photos";
import { VEHICLE } from "@/lib/rentals";
import { when } from "@/lib/local-time";
import type { RentalBooking } from "@/lib/types";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { useApiData } from "@/components/useApiData";
import { PaymentPanel } from "@/components/PaymentPanel";
import { BookingLayout, BookingNotFound } from "@/components/trips/BookingLayout";

function Confirmation({ id }: { id: string }) {
  const isNew = useSearchParams().get("new") === "1";
  const ok = /^\d+$/.test(id);
  const { data: b, error, setData, reload } = useApiData<RentalBooking>(ok ? `/rentals/bookings/${id}` : null);
  const [msg, setMsg] = useState("");
  if (error || !ok) return <BookingNotFound />;
  if (!b) return <Loading />;
  const V = VEHICLE[b.type];

  async function cancel() {
    if (!b || !window.confirm(`Cancel rental ${b.reference}?`)) return;
    try { setData(await api<RentalBooking>(`/rentals/bookings/${b.id}/cancel`, { method: "POST" })); setMsg(""); }
    catch (e) { setMsg((e as Error).message); }
  }

  return (
    <BookingLayout isNew={isNew} title={isNew ? "Your ride is requested!" : b.model} reference={b.reference} status={b.status} image={b.imageUrl || (b.type === "SCOOTER" || b.type === "MOTORBIKE" ? PHOTO.roadTrip : null)} icon={V.icon}
      steps={["On the road", "Returned"]} started={new Date(b.startAt) <= new Date()}
      facts={[
        { icon: V.icon, label: "Vehicle", value: `${b.model} (${V.label})${b.units > 1 ? ` × ${b.units}` : ""}` },
        { icon: ShieldCheck, label: "Deposit (refundable, at the shop)", value: inr(b.deposit) },
        { icon: KeyRound, label: "Pick-up (local time)", value: when(b.startAt, b.timeZone) },
        { icon: Undo2, label: "Return (local time)", value: when(b.endAt, b.timeZone) },
        { icon: MapPin, label: "Shop", wide: true, value: <><Link href={`/rentals/shops/${b.shopId}`} className="underline-offset-4 hover:underline">{b.shopName}</Link>, {b.shopAddress}</> },
        { icon: Phone, label: "Your phone", value: b.contactPhone },
        ...(b.notes ? [{ icon: MessageSquareText, label: "Notes", value: b.notes, wide: true }] : []),
      ]}
      next={[
        <>The shop checks your request and calls you to confirm. The status then changes to <strong>CONFIRMED</strong>.</>,
        <>At pick-up, bring your driving licence and an ID (passport for foreign visitors), and the deposit.</>,
        <>Check the vehicle with the shop and take photos of any scratches before you ride off.</>,
      ]}
      price={<>
        <p className="text-sm text-ink-muted">Rental total{b.payment === "PAID" ? ", paid online" : ", pay at pick-up or online"}</p>
        <p className="text-4xl font-semibold tracking-tight">{inr(b.totalAmount)}</p>
        <PaymentPanel kind="RENTAL" bookingId={b.id} amount={b.totalAmount} payment={b.payment} open={b.cancellable} onChange={reload}
          note={b.deposit > 0 ? `the refundable deposit of ${inr(b.deposit)} at the shop` : undefined} />
        <Alert>{msg}</Alert>
      </>}
      actions={<>
        <Link href={goUrl({ lat: b.shopLat, lng: b.shopLng }, b.shopName, "WALK")} className="btn-soft"><Building2 size={16} /> See the way in 3D</Link>
        <a href={directionsUrl(null, { lat: b.shopLat, lng: b.shopLng }, "WALK")} target="_blank" rel="noopener noreferrer" className="btn-soft"><Navigation size={16} /> Directions to the shop <ArrowUpRight size={14} /></a>
        <a href={`tel:${b.shopPhone.replace(/\s/g, "")}`} className="btn-ghost"><Phone size={16} /> Call {b.shopPhone}</a>
        <button onClick={() => window.print()} className="btn-ghost app:hidden"><Printer size={16} /> Print</button>
        {b.cancellable && <button onClick={cancel} className="btn-danger">Cancel rental</button>}
      </>} />
  );
}

export default function RentalBookingPage({ params }: { params: { id: string } }) {
  return <section className="container pt-24"><Suspense><Confirmation id={params.id} /></Suspense></section>;
}

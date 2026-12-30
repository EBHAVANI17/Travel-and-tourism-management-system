"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowUpRight, BedDouble, LogIn, LogOut, MapPin, MessageSquareText, Navigation, Phone, Printer, Users, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { directionsUrl } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";
import { KIND, clock, day } from "@/lib/stays";
import type { StayBooking } from "@/lib/types";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { useApiData } from "@/components/useApiData";
import { PaymentPanel } from "@/components/PaymentPanel";
import { BookingLayout, BookingNotFound } from "@/components/trips/BookingLayout";

function Confirmation({ id }: { id: string }) {
  const isNew = useSearchParams().get("new") === "1";
  const ok = /^\d+$/.test(id);
  const { data: b, error, setData, reload } = useApiData<StayBooking>(ok ? `/stays/bookings/${id}` : null);
  const [msg, setMsg] = useState("");
  if (error || !ok) return <BookingNotFound />;
  if (!b) return <Loading />;

  async function cancel() {
    if (!b || !window.confirm(`Cancel stay ${b.reference}?`)) return;
    try { setData(await api<StayBooking>(`/stays/bookings/${b.id}/cancel`, { method: "POST" })); setMsg(""); }
    catch (e) { setMsg((e as Error).message); }
  }

  return (
    <BookingLayout isNew={isNew} title={isNew ? "Your stay is requested!" : b.hotelName} reference={b.reference} status={b.status} image={b.imageUrl} icon={KIND[b.kind].icon}
      steps={["Your stay", "Checked out"]} started={new Date(`${b.checkIn}T00:00:00`) <= new Date()}
      facts={[
        { icon: MapPin, label: "Stay", wide: true, value: <><Link href={`/stays/hotels/${b.hotelId}`} className="underline-offset-4 hover:underline">{b.hotelName}</Link>, {b.hotelAddress}</> },
        { icon: LogIn, label: "Check-in", value: `${day(b.checkIn)}, from ${clock(b.hotelCheckIn)}` },
        { icon: LogOut, label: "Check-out", value: `${day(b.checkOut)}, by ${clock(b.hotelCheckOut)}` },
        { icon: BedDouble, label: "Room", value: `${b.roomName}${b.rooms > 1 ? ` × ${b.rooms}` : ""}${b.breakfastIncluded ? " · breakfast included" : ""}` },
        { icon: Users, label: "Guests", value: `${b.guests} · ${b.nights} night${b.nights === 1 ? "" : "s"}` },
        { icon: Phone, label: "Your phone", value: b.contactPhone },
        ...(b.notes ? [{ icon: MessageSquareText, label: "Requests", value: b.notes, wide: true }] : []),
      ]}
      next={[
        <>The property checks your request and confirms it, usually by phone. The status then changes to <strong>CONFIRMED</strong>.</>,
        <>At check-in, every adult shows a photo ID (Aadhaar, passport or driving licence; passport and visa for foreign guests).</>,
        <>You can cancel for free here until the day before check-in.</>,
      ]}
      price={<>
        <p className="text-sm text-ink-muted">Total{b.payment === "PAID" ? ", paid online" : ", pay at check-in or online"}</p>
        <p className="text-4xl font-semibold tracking-tight">{inr(b.totalAmount)}</p>
        <PaymentPanel kind="STAY" bookingId={b.id} amount={b.totalAmount} payment={b.payment} open={b.cancellable} onChange={reload} />
        <Alert>{msg}</Alert>
      </>}
      actions={<>
        <Link href={goUrl({ lat: b.hotelLat, lng: b.hotelLng }, b.hotelName, "CAB")} className="btn-soft"><Building2 size={16} /> See the way in 3D</Link>
        <a href={directionsUrl(null, { lat: b.hotelLat, lng: b.hotelLng }, "CAB")} target="_blank" rel="noopener noreferrer" className="btn-soft"><Navigation size={16} /> Directions <ArrowUpRight size={14} /></a>
        <a href={`tel:${b.hotelPhone.replace(/\s/g, "")}`} className="btn-ghost"><Phone size={16} /> Call {b.hotelPhone}</a>
        <button onClick={() => window.print()} className="btn-ghost app:hidden"><Printer size={16} /> Print</button>
        {b.cancellable && <button onClick={cancel} className="btn-danger">Cancel stay</button>}
      </>} />
  );
}

export default function StayBookingPage({ params }: { params: { id: string } }) {
  return <section className="container pt-24"><Suspense><Confirmation id={params.id} /></Suspense></section>;
}

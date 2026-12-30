"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Luggage, MapPin, MessageSquareText, Phone, Printer, Users } from "lucide-react";
import { date, inr } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Loading } from "@/components/Loading";
import { useApiData } from "@/components/useApiData";
import { PaymentPanel } from "@/components/PaymentPanel";
import { BookingLayout, BookingNotFound } from "@/components/trips/BookingLayout";

function Confirmation({ id }: { id: string }) {
  const isNew = useSearchParams().get("new") === "1";
  const ok = /^\d+$/.test(id);
  const { data: b, error, reload } = useApiData<Booking>(ok ? `/bookings/${id}` : null);
  if (error || !ok) return <BookingNotFound />;
  if (!b) return <Loading />;
  return (
    <BookingLayout isNew={isNew} title={isNew ? `You’re going to ${b.location}!` : b.packageName} reference={b.reference} status={b.status} image={b.imageUrl} icon={Luggage}
      steps={["Your trip", "Back home"]} started={new Date(`${b.travelDate}T00:00:00`) <= new Date()}
      facts={[
        { icon: Luggage, label: "Trip", value: <Link href={`/packages/${b.packageId}`} className="underline-offset-4 hover:underline">{b.packageName}</Link> },
        { icon: MapPin, label: "Destination", value: b.location },
        { icon: CalendarDays, label: "Dates", value: `${date(b.travelDate)} → ${date(b.returnDate)}` },
        { icon: Users, label: "Travellers", value: b.travelers },
        { icon: Phone, label: "Your phone", value: b.contactPhone },
        ...(b.specialRequests ? [{ icon: MessageSquareText, label: "Requests", value: b.specialRequests, wide: true }] : []),
      ]}
      next={[
        <>The agency reviews your request and confirms your dates, usually within a few hours.</>,
        <>The status changes to <strong>CONFIRMED</strong> in My trips.</>,
        <>Read the <Link href="/guide" className="font-semibold text-navy underline">traveller guide</Link> for packing and safety tips.</>,
      ]}
      price={<>
        <p className="text-sm text-ink-muted">Total{b.payment === "PAID" ? ", paid online" : ""}</p>
        <p className="text-4xl font-semibold tracking-tight">{inr(b.totalAmount)}</p>
        <PaymentPanel kind="PACKAGE" bookingId={b.id} amount={b.totalAmount} payment={b.payment} open={b.cancellable} onChange={reload} />
      </>}
      actions={<button onClick={() => window.print()} className="btn-ghost app:hidden"><Printer size={16} /> Print confirmation</button>} />
  );
}

export default function TripPage({ params }: { params: { id: string } }) {
  return <section className="container pt-24"><Suspense><Confirmation id={params.id} /></Suspense></section>;
}

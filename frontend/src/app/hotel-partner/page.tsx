"use client";
import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, BedDouble, CalendarCheck, Hotel, IndianRupee, Pencil, Plus, ShieldAlert, Timer } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { KIND, clock, day } from "@/lib/stays";
import type { BookingStatus, HotelDashboard, StayBooking } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentChip } from "@/components/PaymentChip";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { Kpis, Outlook, StatusFilter } from "@/components/console/Panels";
import { useApiData } from "@/components/useApiData";

const ACTIONS: Partial<Record<BookingStatus, { to: BookingStatus; label: string; danger?: boolean }[]>> = {
  PENDING: [{ to: "CONFIRMED", label: "Confirm" }, { to: "CANCELLED", label: "Decline", danger: true }],
  CONFIRMED: [{ to: "COMPLETED", label: "Checked out" }, { to: "CANCELLED", label: "Cancel", danger: true }],
};

export default function HotelPartnerPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApiData<HotelDashboard>("/hotel-partner/dashboard");
  const [show, setShow] = useState<BookingStatus | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function setStatus(b: StayBooking, status: BookingStatus) {
    if (status === "CANCELLED" && !window.confirm(`Cancel ${b.reference} for ${b.customerName}? Please call them too.`)) return;
    try {
      await api(`/hotel-partner/bookings/${b.id}/status`, { method: "PUT", body: { status } });
      setMsg({ ok: `${b.reference} marked ${status.toLowerCase()}.` }); reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }
  async function toggle(path: string, name: string) {
    try {
      const r = await api<{ active: boolean }>(path, { method: "POST" });
      setMsg({ ok: r.active ? `${name} is live again.` : `${name} is now hidden from travellers.` }); reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  if (error?.status === 403) return <PageHeader eyebrow="Hotel console" title="Hotel partners only" text="This area is for hotels, homestays and hostels. Register your property to list your rooms." />;

  return (
    <>
      <PageHeader eyebrow={user?.role === "ADMIN" ? "Administrator" : user?.companyName ?? "Hotel partner"} title={<>Hotel <em>console</em></>}>
        <div className="flex flex-wrap gap-3">
          {user?.role !== "ADMIN" && <Link href="/payouts" className="btn-ghost lg:hidden">Payouts</Link>}
          <Link href="/hotel-partner/hotels/new" className="btn-primary"><Plus size={16} /> Add property</Link>
        </div>
      </PageHeader>
      <section className="container mt-6 grid gap-6">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? (error && error.status !== 403 ? error.message : "")}</Alert>
        {!data ? <Loading /> : <>
          <Kpis items={[
            { icon: Timer, label: "New requests", value: data.stats.pending, alert: data.stats.pending > 0 },
            { icon: CalendarCheck, label: "Arriving in 7 days", value: data.stats.arrivingSoon },
            { icon: BedDouble, label: "Rooms listed", value: data.stats.rooms },
            { icon: IndianRupee, label: "Earned (completed stays)", value: inr(data.stats.earned) },
          ]} />
          {data.bookings.length > 0 && <Outlook rows={data.bookings.map((b) => ({ key: b.reference, day: b.checkIn, total: b.totalAmount, status: b.status, who: b.customerName ?? "Guest", what: `${b.roomName}, ${b.hotelName}` }))} />}

          {data.hotels.length === 0 && (
            <div className="card p-10 text-center">
              <Hotel className="mx-auto text-navy" size={32} />
              <h2 className="mt-3 text-xl font-semibold">Add your first property</h2>
              <p className="mt-2 text-ink-muted">Put your hotel or homestay on the map, add your rooms with prices, and travellers visiting nearby places can book.</p>
              <Link href="/hotel-partner/hotels/new" className="btn-primary mt-5"><Plus size={16} /> Add property</Link>
            </div>
          )}

          {data.hotels.length > 0 && (
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Booking requests</h2>{data.bookings.length > 0 && <StatusFilter rows={data.bookings} value={show} onChange={setShow} />}</div>
              {data.bookings.length === 0 ? <p className="card p-8 text-center text-ink-muted">No bookings yet. Travellers near your property will find you under Stays.</p> : (
                <div className="card overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                      <tr>{["Ref", "Guest", "Room", "Check-in → out", "Total", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {data.bookings.filter((b) => !show || b.status === show).map((b) => (
                        <tr key={b.id} className="border-t border-line align-top hover:bg-mist/50">
                          <td className="whitespace-nowrap px-4 py-3 font-medium">{b.reference}</td>
                          <td className="px-4 py-3"><strong>{b.customerName}</strong> <span className="text-xs text-ink-muted">· {b.guests} guest{b.guests === 1 ? "" : "s"}</span><br />
                            <a href={`tel:${b.contactPhone.replace(/\s/g, "")}`} className="text-xs text-navy hover:underline">{b.contactPhone}</a>
                            <span className="text-xs text-ink-muted"> · {b.customerEmail}</span>
                            {b.notes && <><br /><em className="text-xs text-ink-soft">&ldquo;{b.notes}&rdquo;</em></>}</td>
                          <td className="px-4 py-3">{b.roomName}{b.rooms > 1 ? ` × ${b.rooms}` : ""}<br /><span className="text-xs text-ink-muted">{b.hotelName}</span></td>
                          <td className="whitespace-nowrap px-4 py-3">{day(b.checkIn)}<br /><span className="text-ink-muted">→ {day(b.checkOut)} · {b.nights} night{b.nights === 1 ? "" : "s"}</span></td>
                          <td className="px-4 py-3">{inr(b.totalAmount)}<br /><span className="text-xs text-ink-muted">{b.payment === "PAID" ? "paid online" : "at check-in"}</span></td>
                          <td className="px-4 py-3"><div className="flex flex-col items-start gap-1.5"><StatusBadge status={b.status} /><PaymentChip payment={b.payment} /></div></td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              {(ACTIONS[b.status] ?? []).map((a) => (
                                <button key={a.to} onClick={() => setStatus(b, a.to)} aria-label={`${a.label} ${b.reference}`}
                                  className={a.danger ? "btn-ghost px-3 py-1.5 text-danger" : "btn-primary px-3 py-1.5"}>{a.label}</button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {data.hotels.map((h) => {
            const K = KIND[h.kind];
            return (
              <div key={h.id} className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold"><K.icon size={18} className="text-navy" /> {h.name}
                      {h.verified ? <span className="inline-flex items-center gap-1 rounded-full bg-navy-wash px-2 py-0.5 text-xs font-bold text-navy"><BadgeCheck size={13} /> Verified</span>
                        : <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-2 py-0.5 text-xs font-bold text-[#9A6A12]"><ShieldAlert size={13} /> Awaiting verification</span>}
                      {!h.active && <StatusBadge status="HIDDEN" />}
                    </h2>
                    <p className="text-sm text-ink-muted">{h.kindLabel}{h.stars ? ` · ${h.stars}-star` : ""} · {h.address} · {h.phone} · in {clock(h.checkIn)}, out {clock(h.checkOut)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/stays/hotels/${h.id}`} className="btn-ghost px-3 py-1.5 text-sm">View as traveller</Link>
                    <Link href={`/hotel-partner/hotels/${h.id}`} className="btn-ghost px-3 py-1.5 text-sm"><Pencil size={14} /> Edit property</Link>
                    <button onClick={() => toggle(`/hotel-partner/hotels/${h.id}/toggle`, h.name)} className="btn-ghost px-3 py-1.5 text-sm">{h.active ? "Hide property" : "Show property"}</button>
                    <Link href={`/hotel-partner/hotels/${h.id}/rooms/new`} className="btn-primary px-3 py-1.5 text-sm"><Plus size={14} /> Add room</Link>
                  </div>
                </div>
                {h.rooms.length === 0 ? <p className="mt-4 rounded-2xl bg-mist p-4 text-sm text-ink-muted">No rooms yet. Add one so travellers can book.</p> : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead className="text-xs uppercase tracking-wider text-ink-muted">
                        <tr>{["Room", "Per night", "Fri & Sat", "Sleeps", "Rooms", "Status", ""].map((t, i) => <th key={i} className="px-3 py-2 font-semibold">{t}</th>)}</tr>
                      </thead>
                      <tbody>
                        {h.rooms.map((r) => (
                          <tr key={r.id} className="border-t border-line">
                            <td className="px-3 py-2.5"><span className="font-semibold">{r.name}</span><br /><span className="text-xs text-ink-muted">{r.beds ?? ""}{r.breakfastIncluded ? " · breakfast" : ""}</span></td>
                            <td className="px-3 py-2.5">{inr(r.pricePerNight)}</td>
                            <td className="px-3 py-2.5">{r.weekendPrice ? inr(r.weekendPrice) : <span className="text-ink-muted">same</span>}</td>
                            <td className="px-3 py-2.5">{r.capacity}</td>
                            <td className="px-3 py-2.5">{r.totalRooms}</td>
                            <td className="px-3 py-2.5"><StatusBadge status={r.active ? "LIVE" : "HIDDEN"} /></td>
                            <td className="flex gap-2 px-3 py-2.5">
                              <Link href={`/hotel-partner/rooms/${r.id}`} className="btn-ghost px-3 py-1.5">Edit</Link>
                              <button onClick={() => toggle(`/hotel-partner/rooms/${r.id}/toggle`, r.name)} className="btn-ghost px-3 py-1.5">{r.active ? "Hide" : "Show"}</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </>}
      </section>
    </>
  );
}

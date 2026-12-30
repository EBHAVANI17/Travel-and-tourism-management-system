"use client";
import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, CalendarClock, Car, IndianRupee, Pencil, Plus, ShieldAlert, Store, Timer } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { VEHICLE, rates } from "@/lib/rentals";
import { when } from "@/lib/local-time";
import type { BookingStatus, RentalBooking, RentalDashboard } from "@/lib/types";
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
  CONFIRMED: [{ to: "COMPLETED", label: "Returned" }, { to: "CANCELLED", label: "Cancel", danger: true }],
};

export default function RentalPartnerPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApiData<RentalDashboard>("/rental-partner/dashboard");
  const [show, setShow] = useState<BookingStatus | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function setStatus(b: RentalBooking, status: BookingStatus) {
    if (status === "CANCELLED" && !window.confirm(`Cancel ${b.reference} for ${b.customerName}? Please call them too.`)) return;
    try {
      await api(`/rental-partner/bookings/${b.id}/status`, { method: "PUT", body: { status } });
      setMsg({ ok: `${b.reference} marked ${status.toLowerCase()}.` }); reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }
  async function toggle(path: string, name: string) {
    try {
      const r = await api<{ active: boolean }>(path, { method: "POST" });
      setMsg({ ok: r.active ? `${name} is live again.` : `${name} is now hidden from travellers.` }); reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  if (error?.status === 403) return <PageHeader eyebrow="Rental console" title="Rental partners only" text="This area is for vehicle rental partners. Register a rental business to list your vehicles." />;

  return (
    <>
      <PageHeader eyebrow={user?.role === "ADMIN" ? "Administrator" : user?.companyName ?? "Rental partner"} title={<>Rental <em>console</em></>}>
        <div className="flex flex-wrap gap-3">
          {user?.role !== "ADMIN" && <Link href="/payouts" className="btn-ghost lg:hidden">Payouts</Link>}
          <Link href="/rental-partner/shops/new" className="btn-primary"><Plus size={16} /> Add shop</Link>
        </div>
      </PageHeader>
      <section className="container mt-6 grid gap-6">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? (error && error.status !== 403 ? error.message : "")}</Alert>
        {!data ? <Loading /> : <>
          <Kpis items={[
            { icon: Timer, label: "New requests", value: data.stats.pending, alert: data.stats.pending > 0 },
            { icon: CalendarClock, label: "Upcoming pick-ups", value: data.stats.upcoming },
            { icon: Car, label: "Vehicles listed", value: data.stats.vehicles },
            { icon: IndianRupee, label: "Earned (returned rentals)", value: inr(data.stats.earned) },
          ]} />
          {data.bookings.length > 0 && <Outlook rows={data.bookings.map((b) => ({ key: b.reference, day: new Intl.DateTimeFormat("en-CA", { timeZone: b.timeZone }).format(new Date(b.startAt)), total: b.totalAmount, status: b.status, who: b.customerName ?? "Traveller", what: b.model }))} />}

          {data.shops.length === 0 && (
            <div className="card p-10 text-center">
              <Store className="mx-auto text-navy" size={32} />
              <h2 className="mt-3 text-xl font-semibold">Add your first shop</h2>
              <p className="mt-2 text-ink-muted">Put your shop on the map, add your scooters, bikes and cars with prices, and travellers nearby can book them.</p>
              <Link href="/rental-partner/shops/new" className="btn-primary mt-5"><Plus size={16} /> Add shop</Link>
            </div>
          )}

          {data.shops.length > 0 && (
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Booking requests</h2>{data.bookings.length > 0 && <StatusFilter rows={data.bookings} value={show} onChange={setShow} />}</div>
              {data.bookings.length === 0 ? <p className="card p-8 text-center text-ink-muted">No bookings yet. Travellers near your shops will find you under Rentals.</p> : (
                <div className="card overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                      <tr>{["Ref", "Traveller", "Vehicle", "Pick-up → return", "Total", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {data.bookings.filter((b) => !show || b.status === show).map((b) => (
                        <tr key={b.id} className="border-t border-line align-top hover:bg-mist/50">
                          <td className="whitespace-nowrap px-4 py-3 font-medium">{b.reference}</td>
                          <td className="px-4 py-3"><strong>{b.customerName}</strong><br />
                            <a href={`tel:${b.contactPhone.replace(/\s/g, "")}`} className="text-xs text-navy hover:underline">{b.contactPhone}</a>
                            <span className="text-xs text-ink-muted"> · {b.customerEmail}</span>
                            {b.notes && <><br /><em className="text-xs text-ink-soft">&ldquo;{b.notes}&rdquo;</em></>}</td>
                          <td className="px-4 py-3">{b.model}{b.units > 1 ? ` × ${b.units}` : ""}<br /><span className="text-xs text-ink-muted">{b.shopName}</span></td>
                          <td className="whitespace-nowrap px-4 py-3">{when(b.startAt, b.timeZone)}<br /><span className="text-ink-muted">→ {when(b.endAt, b.timeZone)}</span></td>
                          <td className="px-4 py-3">{inr(b.totalAmount)}<br /><span className="text-xs text-ink-muted">{b.payment === "PAID" ? "paid online, " : ""}+ {inr(b.deposit)} deposit</span></td>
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

          {data.shops.map((s) => (
            <div key={s.id} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold">{s.name}
                    {s.verified ? <span className="inline-flex items-center gap-1 rounded-full bg-navy-wash px-2 py-0.5 text-xs font-bold text-navy"><BadgeCheck size={13} /> Verified</span>
                      : <span className="inline-flex items-center gap-1 rounded-full bg-sun/15 px-2 py-0.5 text-xs font-bold text-[#9A6A12]"><ShieldAlert size={13} /> Awaiting verification</span>}
                    {!s.active && <StatusBadge status="HIDDEN" />}
                  </h2>
                  <p className="text-sm text-ink-muted">{s.address} · {s.phone}{s.openHours ? ` · ${s.openHours}` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/rentals/shops/${s.id}`} className="btn-ghost px-3 py-1.5 text-sm">View as traveller</Link>
                  <Link href={`/rental-partner/shops/${s.id}`} className="btn-ghost px-3 py-1.5 text-sm"><Pencil size={14} /> Edit shop</Link>
                  <button onClick={() => toggle(`/rental-partner/shops/${s.id}/toggle`, s.name)} className="btn-ghost px-3 py-1.5 text-sm">{s.active ? "Hide shop" : "Show shop"}</button>
                  <Link href={`/rental-partner/shops/${s.id}/vehicles/new`} className="btn-primary px-3 py-1.5 text-sm"><Plus size={14} /> Add vehicle</Link>
                </div>
              </div>
              {s.vehicles.length === 0 ? <p className="mt-4 rounded-2xl bg-mist p-4 text-sm text-ink-muted">No vehicles yet. Add one so travellers can book.</p> : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wider text-ink-muted">
                      <tr>{["Vehicle", "Price", "Deposit", "Min", "Units", "Status", ""].map((h, i) => <th key={i} className="px-3 py-2 font-semibold">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {s.vehicles.map((v) => {
                        const V = VEHICLE[v.type];
                        return (
                          <tr key={v.id} className="border-t border-line">
                            <td className="px-3 py-2.5"><span className="inline-flex items-center gap-2 font-semibold"><V.icon size={16} className="text-navy" /> {v.model}</span><br /><span className="text-xs text-ink-muted">{V.label} · {v.seats} seats</span></td>
                            <td className="px-3 py-2.5">{rates(v)}</td>
                            <td className="px-3 py-2.5">{inr(v.deposit)}</td>
                            <td className="px-3 py-2.5">{v.minHours} h</td>
                            <td className="px-3 py-2.5">{v.units}</td>
                            <td className="px-3 py-2.5"><StatusBadge status={v.active ? "LIVE" : "HIDDEN"} /></td>
                            <td className="flex gap-2 px-3 py-2.5">
                              <Link href={`/rental-partner/vehicles/${v.id}`} className="btn-ghost px-3 py-1.5">Edit</Link>
                              <button onClick={() => toggle(`/rental-partner/vehicles/${v.id}/toggle`, v.model)} className="btn-ghost px-3 py-1.5">{v.active ? "Hide" : "Show"}</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </>}
      </section>
    </>
  );
}

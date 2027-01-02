"use client";
import Link from "next/link";
import { useState } from "react";
import { Building2, IndianRupee, Package, Plus, Star, Timer, Users } from "lucide-react";
import { api } from "@/lib/api";
import { date, inr, rating } from "@/lib/format";
import type { AgencyForm, Booking, BookingStatus, Dashboard } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentChip } from "@/components/PaymentChip";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { Kpis, Outlook, StatusFilter } from "@/components/console/Panels";
import { useApiData } from "@/components/useApiData";

const STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

export default function PartnerPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApiData<Dashboard>("/partner/dashboard");
  const profile = useApiData<AgencyForm | undefined>("/partner/agency");
  const [show, setShow] = useState<BookingStatus | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function setStatus(b: Booking, status: string) {
    try {
      await api(`/partner/bookings/${b.id}/status`, { body: { status } });
      setMsg({ ok: `${b.reference} marked ${status.toLowerCase()}.` }); reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }
  async function toggle(id: number, name: string) {
    try {
      const r = await api<{ active: boolean }>(`/partner/packages/${id}/toggle`, { method: "POST" });
      setMsg({ ok: r.active ? `${name} is live again.` : `${name} is now hidden from travellers.` }); reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  if (error?.status === 403) return <PageHeader eyebrow="Partner console" title="Partners only" text="This area is for travel agency partners." />;

  return (
    <>
      <PageHeader eyebrow={user?.role === "ADMIN" ? "Administrator" : user?.companyName ?? "Partner"} title={<>Partner <em>console</em></>}>
        <div className="flex flex-wrap gap-3">
          {user?.role !== "ADMIN" && <><Link href="/payouts" className="btn-ghost lg:hidden">Payouts</Link><Link href="/partner/agency" className="btn-ghost lg:hidden">Agency page</Link></>}
          <Link href="/partner/packages/new" className="btn-primary"><Plus size={16} /> New package</Link>
        </div>
      </PageHeader>
      <section className="container mt-6 grid gap-6">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? (error && error.status !== 403 ? error.message : "")}</Alert>
        {user?.role === "AGENCY" && profile.data === undefined && (
          <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-peach p-5"><Building2 size={24} aria-hidden /><p className="min-w-0 flex-1 font-medium">Add your address and phone so travellers can find you.</p><Link href="/partner/agency" className="btn-primary">Set up your page</Link></div>
        )}
        {!data ? <Loading /> : <>
          <Kpis items={[
            { icon: IndianRupee, label: "Confirmed revenue", value: inr(data.revenue) },
            { icon: Timer, label: "Pending requests", value: data.pending, alert: data.pending > 0 },
            { icon: Users, label: "Travellers booked", value: data.travellers },
            { icon: Package, label: "Packages", value: data.packages.length },
          ]} />
          {data.bookings.length > 0 && <Outlook rows={data.bookings.map((b) => ({ key: b.reference, day: b.travelDate, total: b.totalAmount, status: b.status, who: b.customerName ?? "Traveller", what: b.packageName }))} />}

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Bookings</h2>{data.bookings.length > 0 && <StatusFilter rows={data.bookings} value={show} onChange={setShow} />}</div>
            {data.bookings.length === 0 ? <p className="card p-8 text-center text-ink-muted">No bookings yet. Share your package links to get started.</p> : (
              <div className="card overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                    <tr>{["Ref", "Traveller", "Package", "Date", "Pax", "Total", "Status", "Update"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {data.bookings.filter((b) => !show || b.status === show).map((b) => (
                      <tr key={b.id} className="border-t border-line align-top hover:bg-mist/50">
                        <td className="whitespace-nowrap px-4 py-3 font-medium">{b.reference}</td>
                        <td className="px-4 py-3"><strong>{b.customerName}</strong><br /><span className="text-xs text-ink-muted">{b.customerEmail} · {b.contactPhone}</span>
                          {b.specialRequests && <><br /><em className="text-xs text-ink-soft">&ldquo;{b.specialRequests}&rdquo;</em></>}</td>
                        <td className="px-4 py-3">{b.packageName}</td>
                        <td className="whitespace-nowrap px-4 py-3">{date(b.travelDate)}</td>
                        <td className="px-4 py-3">{b.travelers}</td>
                        <td className="px-4 py-3">{inr(b.totalAmount)}</td>
                        <td className="px-4 py-3"><div className="flex flex-col items-start gap-1.5"><StatusBadge status={b.status} /><PaymentChip payment={b.payment} /></div></td>
                        <td className="px-4 py-3">
                          <select aria-label={`Status for ${b.reference}`} value={b.status} onChange={(e) => setStatus(b, e.target.value)} className="rounded-xl border border-line bg-white px-2 py-1.5 text-sm">
                            {STATUSES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-xl font-semibold">Packages</h2>
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                  <tr>{["Package", "Category", "Price", "Days", "Rating", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {data.packages.map((p) => (
                    <tr key={p.id} className="border-t border-line hover:bg-mist/50">
                      <td className="px-4 py-3"><Link href={`/packages/${p.id}`} className="font-semibold hover:text-navy">{p.name}</Link><br /><span className="text-xs text-ink-muted">{p.location}</span></td>
                      <td className="px-4 py-3">{p.category}</td>
                      <td className="px-4 py-3">{inr(p.price)}</td>
                      <td className="px-4 py-3">{p.durationDays}</td>
                      <td className="px-4 py-3"><span className="inline-flex items-center gap-1"><Star size={13} className="text-sun" fill="currentColor" />{rating(p.ratingAvg, p.ratingCount)}</span> <span className="text-xs text-ink-muted">({p.ratingCount})</span></td>
                      <td className="px-4 py-3"><StatusBadge status={p.active ? "LIVE" : "HIDDEN"} /></td>
                      <td className="flex gap-2 px-4 py-3">
                        <Link href={`/partner/packages/${p.id}`} className="btn-ghost px-3 py-1.5">Edit</Link>
                        <button onClick={() => toggle(p.id, p.name)} className="btn-ghost px-3 py-1.5">{p.active ? "Hide" : "Publish"}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>}
      </section>
    </>
  );
}

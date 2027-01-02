"use client";
import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { BadgeCheck, CreditCard, MailWarning, Plus, Save, ShieldCheck, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import type { AdminAgency, AdminPayouts, AdminHotel, AdminPlace, AdminShop, FareRule, OpsOverview } from "@/lib/types";
import { PayoutsPanel } from "@/components/admin/PayoutsPanel";
import { OpsPanel } from "@/components/admin/OpsPanel";
import { paise } from "@/lib/format";
import { KIND } from "@/lib/stays";
import { CATEGORY } from "@/lib/explore";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { Kpis } from "@/components/console/Panels";
import { useApiData } from "@/components/useApiData";

export default function AdminPage() {
  const [tab, setTab] = useState<"places" | "fares" | "shops" | "hotels" | "agencies" | "payouts" | "ops">("places");
  const places = useApiData<AdminPlace[]>("/admin/places");
  const agencies = useApiData<AdminAgency[]>("/admin/agencies");
  const fares = useApiData<FareRule[]>("/admin/fares");
  const shops = useApiData<AdminShop[]>("/admin/rentals/shops");
  const hotels = useApiData<AdminHotel[]>("/admin/stays/hotels");
  const payouts = useApiData<AdminPayouts>("/admin/payouts");
  const ops = useApiData<OpsOverview>("/admin/ops");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [filter, setFilter] = useState("");

  if (places.error?.status === 403) return <PageHeader eyebrow="Admin" title="Admins only" text="This area is for Travvy administrators." />;

  async function toggle(p: AdminPlace) {
    try {
      const r = await api<{ active: boolean }>(`/admin/places/${p.id}/toggle`, { method: "POST" });
      setMsg({ ok: `${p.name} is ${r.active ? "visible" : "hidden"} in Explore nearby.` }); places.reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  async function verify(s: AdminShop) {
    try {
      const r = await api<{ verified: boolean }>(`/admin/rentals/shops/${s.id}/verify`, { method: "POST" });
      setMsg({ ok: r.verified ? `${s.name} is now verified.` : `${s.name} is no longer marked verified.` }); shops.reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  async function verifyHotel(h: AdminHotel) {
    try {
      const r = await api<{ verified: boolean }>(`/admin/stays/hotels/${h.id}/verify`, { method: "POST" });
      setMsg({ ok: r.verified ? `${h.name} is now verified.` : `${h.name} is no longer marked verified.` }); hotels.reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }

  async function verifyAgency(a: AdminAgency) {
    try {
      const r = await api<{ verified: boolean }>(`/admin/agencies/${a.id}/verify`, { method: "POST" });
      setMsg({ ok: r.verified ? `${a.name} is now verified.` : `${a.name} is no longer marked verified.` }); agencies.reload();
    } catch (e) { setMsg({ err: (e as Error).message }); }
  }
  const agenciesToVerify = (agencies.data ?? []).filter((a) => !a.verified).length;
  const hotelsToVerify = (hotels.data ?? []).filter((h) => !h.verified).length;
  const payoutsDue = payouts.data ? payouts.data.due.filter((d) => d.netPaise > 0).length + payouts.data.toSend.length : 0;
  const opsIssues = ops.data ? ops.data.counts.messagesFailed + ops.data.counts.refundsPending : 0;
  const unverified = (shops.data ?? []).filter((s) => !s.verified).length;
  const list = (places.data ?? []).filter((p) => !filter || `${p.name} ${p.city} ${p.category}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <PageHeader eyebrow="Admin" title={<>Admin <em>console</em></>}>
        <Link href="/admin/places/new" className="btn-primary"><Plus size={16} /> Add place</Link>
      </PageHeader>
      <section className="container mt-6 grid gap-5">
        {ops.data && shops.data && hotels.data && agencies.data && payouts.data && <Kpis items={[
          { icon: CreditCard, label: "Paid online, last 24 h", value: paise(ops.data.counts.paidPaise24h) },
          { icon: ShieldCheck, label: "Partners to verify", value: unverified + hotelsToVerify + agenciesToVerify, alert: unverified + hotelsToVerify + agenciesToVerify > 0 },
          { icon: Wallet, label: "Payouts to handle", value: payoutsDue, alert: payoutsDue > 0 },
          { icon: MailWarning, label: "Failed messages and refunds", value: opsIssues, alert: opsIssues > 0 },
        ]} />}
        <div className="flex gap-1 overflow-x-auto rounded-full bg-paper p-1 shadow-soft sm:w-fit" role="tablist">
          {([["places", `Places${places.data ? ` (${places.data.length})` : ""}`], ["fares", "Fare rules"], ["shops", `Rental shops${unverified ? ` (${unverified} to verify)` : ""}`], ["hotels", `Hotels${hotelsToVerify ? ` (${hotelsToVerify} to verify)` : ""}`], ["agencies", `Agencies${agenciesToVerify ? ` (${agenciesToVerify} to verify)` : ""}`], ["payouts", `Payouts${payoutsDue ? ` (${payoutsDue} due)` : ""}`], ["ops", `Operations${opsIssues ? ` (${opsIssues})` : ""}`]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={clsx("flex-1 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition", tab === k ? "bg-ink text-paper" : "text-ink-muted hover:text-ink")}>{l}</button>
          ))}
        </div>
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err ?? places.error?.message ?? fares.error?.message}</Alert>

        {tab === "payouts" && (payouts.data ? <PayoutsPanel data={payouts.data} reload={payouts.reload} onMsg={setMsg} /> : payouts.error ? <Alert>{payouts.error.message}</Alert> : <Loading />)}
        {tab === "places" && (!places.data ? <Loading /> : (
          <>
            <input className="input max-w-sm" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter places" aria-label="Filter places" />
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                  <tr>{["Place", "Category", "City", "Coordinates", "Start point", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.id} className="border-t border-line hover:bg-mist/50">
                      <td className="px-4 py-3 font-semibold">{p.active ? <Link href={`/explore/${p.id}`} className="hover:text-navy">{p.name}</Link> : p.name}</td>
                      <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY[p.category].color }} />{CATEGORY[p.category].label}</span></td>
                      <td className="px-4 py-3">{p.city}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{p.lat.toFixed(4)}, {p.lng.toFixed(4)}</td>
                      <td className="px-4 py-3">{p.startPoint ? "Yes" : ""}</td>
                      <td className="px-4 py-3"><StatusBadge status={p.active ? "LIVE" : "HIDDEN"} /></td>
                      <td className="flex gap-2 px-4 py-3">
                        <Link href={`/admin/places/${p.id}`} className="btn-ghost px-3 py-1.5">Edit</Link>
                        <button onClick={() => toggle(p)} className="btn-ghost px-3 py-1.5">{p.active ? "Hide" : "Show"}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}

        {tab === "shops" && (!shops.data ? <Loading /> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                <tr>{["Shop", "Owner", "Phone", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {shops.data.map((s) => (
                  <tr key={s.id} className="border-t border-line hover:bg-mist/50">
                    <td className="px-4 py-3"><Link href={`/rentals/shops/${s.id}`} className="font-semibold hover:text-navy">{s.name}</Link><br /><span className="text-xs text-ink-muted">{s.address}, {s.city}</span></td>
                    <td className="px-4 py-3">{s.ownerName}<br /><span className="text-xs text-ink-muted">{s.ownerEmail}</span></td>
                    <td className="px-4 py-3">{s.phone}</td>
                    <td className="px-4 py-3">{s.verified ? <span className="inline-flex items-center gap-1 text-xs font-bold text-navy"><BadgeCheck size={14} /> Verified</span> : <span className="text-xs font-bold text-[#9A6A12]">To verify</span>}
                      {!s.active && <> <StatusBadge status="HIDDEN" /></>}</td>
                    <td className="px-4 py-3"><button onClick={() => verify(s)} className={s.verified ? "btn-ghost px-3 py-1.5" : "btn-primary px-3 py-1.5"}>{s.verified ? "Remove badge" : "Mark verified"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {tab === "hotels" && (!hotels.data ? <Loading /> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                <tr>{["Property", "Owner", "Phone", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {hotels.data.map((h) => (
                  <tr key={h.id} className="border-t border-line hover:bg-mist/50">
                    <td className="px-4 py-3"><Link href={`/stays/hotels/${h.id}`} className="font-semibold hover:text-navy">{h.name}</Link><br /><span className="text-xs text-ink-muted">{KIND[h.kind].label} · {h.address}, {h.city}</span></td>
                    <td className="px-4 py-3">{h.ownerName}<br /><span className="text-xs text-ink-muted">{h.ownerEmail}</span></td>
                    <td className="px-4 py-3">{h.phone}</td>
                    <td className="px-4 py-3">{h.verified ? <span className="inline-flex items-center gap-1 text-xs font-bold text-navy"><BadgeCheck size={14} /> Verified</span> : <span className="text-xs font-bold text-[#9A6A12]">To verify</span>}
                      {!h.active && <> <StatusBadge status="HIDDEN" /></>}</td>
                    <td className="px-4 py-3"><button onClick={() => verifyHotel(h)} aria-label={`${h.verified ? "Remove badge from" : "Verify"} ${h.name}`} className={h.verified ? "btn-ghost px-3 py-1.5" : "btn-primary px-3 py-1.5"}>{h.verified ? "Remove badge" : "Mark verified"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {tab === "agencies" && (!agencies.data ? <Loading /> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted">
                <tr>{["Agency", "Owner", "Phone", "Trips", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {agencies.data.map((a) => (
                  <tr key={a.id} className="border-t border-line hover:bg-mist/50">
                    <td className="px-4 py-3"><Link href={`/agencies/${a.id}`} className="font-semibold hover:text-navy">{a.name}</Link><br /><span className="text-xs text-ink-muted">{a.address}, {a.city}, {a.country}</span></td>
                    <td className="px-4 py-3">{a.ownerName}<br /><span className="text-xs text-ink-muted">{a.ownerEmail}</span></td>
                    <td className="px-4 py-3">{a.phone}</td>
                    <td className="px-4 py-3">{a.trips}</td>
                    <td className="px-4 py-3">{a.verified ? <span className="inline-flex items-center gap-1 text-xs font-bold text-navy"><BadgeCheck size={14} /> Verified</span> : <span className="text-xs font-bold text-[#9A6A12]">To verify</span>}</td>
                    <td className="px-4 py-3"><button onClick={() => verifyAgency(a)} aria-label={`${a.verified ? "Remove badge from" : "Verify"} ${a.name}`} className={a.verified ? "btn-ghost px-3 py-1.5" : "btn-primary px-3 py-1.5"}>{a.verified ? "Remove badge" : "Mark verified"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {tab === "ops" && (!ops.data ? <Loading /> : <OpsPanel ops={ops.data} reload={ops.reload} onMsg={setMsg} />)}

        {tab === "fares" && (!fares.data ? <Loading /> : (
          <div className="grid gap-4">
            <p className="text-sm text-ink-muted">Fare = base fare for the first <em>base km</em>, then the per-km rate (capped at the maximum, if set). A mode is suggested only between its min and max road distance. Seats decide how many vehicles a group needs.</p>
            {fares.data.map((f) => <FareEditor key={f.id} f={f} onSaved={(r) => { setMsg({ ok: `${r.city} ${r.label} saved. New estimates apply straight away.` }); fares.reload(); }} onError={(e) => setMsg({ err: e })} />)}
          </div>
        ))}
      </section>
    </>
  );
}

function FareEditor({ f, onSaved, onError }: { f: FareRule; onSaved: (f: FareRule) => void; onError: (e: string) => void }) {
  const [v, setV] = useState(f);
  const [busy, setBusy] = useState(false);
  const num = (k: keyof FareRule, label: string, opt = false) => (
    <label className="field text-xs">{label}
      <input className="input py-2 text-sm" type="number" step="0.01" min={0} required={!opt} value={v[k] == null ? "" : String(v[k])}
        onChange={(e) => setV({ ...v, [k]: e.target.value === "" ? null : Number(e.target.value) })} />
    </label>
  );
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api<FareRule>(`/admin/fares/${f.id}`, { method: "PUT", body: {
        label: v.label, baseFare: v.baseFare, baseKm: v.baseKm, perKm: v.perKm, maxFare: v.maxFare, avgKmh: v.avgKmh,
        minKm: v.minKm, maxKm: v.maxKm, seats: v.seats, notes: v.notes, active: v.active } });
      onSaved(r);
    } catch (err) { onError((err as Error).message); }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className="card grid gap-3 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-navy-wash px-3 py-1 text-xs font-bold text-navy">{f.city} · {f.mode}</span>
        <input className="input max-w-xs py-2 text-sm font-semibold" value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} aria-label="Label" required />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} /> Suggest this mode</label>
        <span className="ml-auto text-xs text-ink-muted">{f.perDay ? "Daily rental price" : ""}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {num("baseFare", f.perDay ? "Price per day (₹)" : "Base fare (₹)")}{num("baseKm", "Base km")}{num("perKm", "Per km (₹)")}{num("maxFare", "Max fare (₹)", true)}
        {num("avgKmh", "Avg speed km/h")}{num("minKm", "Min km")}{num("maxKm", "Max km", true)}{num("seats", "Seats")}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="field min-w-0 flex-1 text-xs">Note shown to travellers<input className="input py-2 text-sm" maxLength={255} value={v.notes ?? ""} onChange={(e) => setV({ ...v, notes: e.target.value })} /></label>
        <button disabled={busy} className="btn-primary py-2.5"><Save size={15} /> {busy ? "Saving..." : "Save"}</button>
      </div>
    </form>
  );
}

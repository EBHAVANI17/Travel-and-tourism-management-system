"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Eye } from "lucide-react";
import { api } from "@/lib/api";
import { date, paise } from "@/lib/format";
import type { AdminPayout, AdminPayouts } from "@/lib/types";

type Msg = { ok?: string; err?: string };
const recent = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 86400000;

/** What each partner is owed, and recording the bank transfers that pay them. Travvy itself never moves the money. */
export function PayoutsPanel({ data, reload, onMsg }: { data: AdminPayouts; reload: () => void; onMsg: (m: Msg) => void }) {
  const [busy, setBusy] = useState(false);
  async function act(path: string, ok: string) {
    setBusy(true);
    try { await api(path, { method: "POST" }); onMsg({ ok }); reload(); } catch (e) { onMsg({ err: (e as Error).message }); }
    setBusy(false);
  }
  return (
    <div className="grid gap-8">
      <p className="rounded-2xl bg-navy-wash px-5 py-4 text-sm">
        {data.demo && <strong>Demo checkout is on, so these are not real debts. </strong>}
        Travvy keeps the accounts but doesn&rsquo;t move money. Create a payout, send it from your bank, then enter the bank&rsquo;s reference here. The partner gets an email.
      </p>

      <div>
        <h2 className="mb-3 text-2xl font-semibold">To send</h2>
        {data.toSend.length === 0 ? <p className="card p-6 text-sm text-ink-muted">No payouts waiting to be sent.</p>
          : <div className="grid gap-3">{data.toSend.map((p) => <ToSend key={p.payout.id} p={p} onDone={(m) => { onMsg(m); reload(); }} />)}</div>}
      </div>

      <div>
        <h2 className="mb-3 text-2xl font-semibold">Due to partners</h2>
        {data.due.length === 0 ? <p className="card flex items-center gap-2 p-6 text-sm text-ink-muted"><CheckCircle2 size={16} className="text-navy" /> Nothing is due.</p> : (
          <div className="grid gap-3">
            {data.due.map((d) => (
              <div key={d.partnerId} className="card p-5">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="min-w-0 flex-1 basis-60">
                    <h3 className="text-lg font-semibold">{d.name}</h3>
                    <p className="text-sm text-ink-muted">{d.email} · {d.account ? d.account.masked : "no bank details yet"}</p>
                    {d.account && recent(d.account.updatedAt) && <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#9A6A12]"><AlertTriangle size={13} /> Bank details changed {date(d.account.updatedAt)}. Call the partner to check before you pay.</p>}
                  </div>
                  <p className="text-2xl font-semibold">{paise(d.netPaise)}</p>
                  <button disabled={busy || !d.account || d.netPaise === 0} aria-label={`Create payout for ${d.name}`} onClick={() => act(`/admin/payouts/partners/${d.partnerId}`, `Payout for ${d.name} created. Send the money, then enter the bank reference.`)} className="btn-primary">Create payout</button>
                </div>
                <ul className="mt-4 divide-y divide-line border-t border-line text-sm">
                  {d.lines.map((l) => (
                    <li key={l.paymentId} className={`flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 ${l.state === "ON_HOLD" ? "text-ink-muted" : ""}`}>
                      <span className="min-w-0 flex-1 basis-60"><strong>{l.reference}</strong> {l.item}</span>
                      <span>{paise(l.grossPaise)}{l.commissionPaise ? ` − ${paise(l.commissionPaise)} fee` : ""}</span>
                      <button disabled={busy} onClick={() => act(`/admin/payouts/payments/${l.paymentId}/hold`, l.state === "ON_HOLD" ? `${l.reference} can be paid out again.` : `${l.reference} is on hold and won't be paid out.`)} aria-label={`${l.state === "ON_HOLD" ? "Release" : "Hold"} ${l.reference}`} className="btn-ghost px-3 py-1.5">{l.state === "ON_HOLD" ? "Release" : "Hold"}</button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {data.recent.length > 0 && (
        <div>
          <h2 className="mb-3 text-2xl font-semibold">Done</h2>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted"><tr>{["Partner", "Amount", "To", "Reference", "Date"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{data.recent.map(({ payout: p, partnerName }) => (
                <tr key={p.id} className="border-t border-line"><td className="px-5 py-3 font-semibold">{partnerName}</td><td className="px-5 py-3">{paise(p.netPaise)}</td><td className="px-5 py-3">{p.masked}</td><td className="px-5 py-3">{p.status === "PAID" ? p.reference : "Cancelled, not sent"}</td><td className="px-5 py-3">{date(p.closedAt ?? p.createdAt)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function ToSend({ p, onDone }: { p: AdminPayout; onDone: (m: Msg) => void }) {
  const id = p.payout.id;
  const [bank, setBank] = useState<Record<string, string> | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(f: () => Promise<Msg | void>) {
    setBusy(true);
    try { const m = await f(); if (m) onDone(m); } catch (e) { onDone({ err: (e as Error).message }); }
    setBusy(false);
  }
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="text-2xl font-semibold">{paise(p.payout.netPaise)}</p>
        <div className="min-w-0 flex-1 basis-60"><h3 className="text-lg font-semibold">{p.partnerName}</h3><p className="text-sm text-ink-muted">{p.payout.masked} · {p.holder} · {p.payout.bookings} booking{p.payout.bookings === 1 ? "" : "s"}</p></div>
        {!bank && <button disabled={busy} onClick={() => run(async () => { setBank(await api(`/admin/payouts/${id}/bank-details`)); })} className="btn-ghost"><Eye size={16} /> Show bank details</button>}
      </div>
      {bank && <dl className="mt-4 grid gap-x-8 gap-y-3 rounded-2xl bg-mist p-5 sm:grid-cols-2">{Object.entries(bank).map(([k, v]) => <div key={k}><dt className="text-xs text-ink-muted">{k}</dt><dd className="select-all break-all font-semibold">{v}</dd></div>)}</dl>}
      <form className="mt-4 flex flex-wrap items-end gap-2.5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/admin/payouts/${id}/sent`, { body: { reference } }); return { ok: `Payout to ${p.partnerName} recorded. They get an email.` }; }); }}>
        <label className="field min-w-0 flex-1 basis-56">Bank reference (UTR) of the transfer<input className="input" required minLength={3} maxLength={60} value={reference} onChange={(e) => setReference(e.target.value)} /></label>
        <button disabled={busy} className="btn-primary">Mark as sent</button>
        <button type="button" disabled={busy} className="btn-danger" onClick={() => window.confirm("Cancel this payout? Only do this if you haven't sent the money. Its bookings become due again.") && run(async () => { await api(`/admin/payouts/${id}/cancel`, { method: "POST" }); return { ok: `Payout to ${p.partnerName} cancelled. Its bookings are due again.` }; })}>Cancel payout</button>
      </form>
    </div>
  );
}

"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Mail, MessageSquare, RefreshCw, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { OpsOverview } from "@/lib/types";

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const REF: Record<string, string> = { PACKAGE: "TRV-", RENTAL: "TRV-R", STAY: "TRV-H" };
const ref = (kind: string, id: number) => `${REF[kind] ?? ""}${String(id).padStart(6, "0")}`;

/** Admin view of messages and refunds: what's stuck, and the buttons to unstick it. */
export function OpsPanel({ ops, reload, onMsg }: { ops: OpsOverview; reload: () => void; onMsg: (m: { ok?: string; err?: string }) => void }) {
  const [busy, setBusy] = useState("");
  const c = ops.counts;

  async function retry(id: number | "all") {
    setBusy(`retry-${id}`);
    try {
      const r = await api<{ queued: number }>(`/admin/ops/messages/${id}/retry`, { method: "POST" });
      onMsg({ ok: `${r.queued} message${r.queued === 1 ? "" : "s"} queued again. They'll go out within a minute.` }); reload();
    } catch (e) { onMsg({ err: (e as Error).message }); }
    setBusy("");
  }

  const setup: [React.ReactNode, string, boolean, string][] = [
    [<Mail key="m" size={18} />, "Email", ops.emailMode === "smtp", ops.emailMode === "smtp" ? "Sending through SMTP" : "Not set up: emails are only written to the log"],
    [<MessageSquare key="s" size={18} />, "SMS", ops.smsMode === "twilio", ops.smsMode === "twilio" ? "Sending through Twilio" : "Not set up: SMS are only written to the log"],
    [<Wallet key="w" size={18} />, "Online payments", ops.paymentProvider === "RAZORPAY", ops.paymentProvider === "RAZORPAY" ? "Razorpay" : ops.paymentProvider === "DEMO" ? "Demo checkout: no real money" : "Off: travellers pay partners directly"],
  ];

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 md:grid-cols-3">
        {setup.map(([icon, label, ok, text]) => (
          <div key={label} className="card flex items-start gap-3 p-5">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${ok ? "bg-moss-wash text-moss" : "bg-cream text-[#9A6A12]"}`}>{icon}</span>
            <div><p className="font-semibold">{label}</p><p className="text-sm text-ink-muted">{text}</p></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {([["Messages waiting", c.messagesPending], ["Messages failed", c.messagesFailed], ["Sent in 24 h", c.messagesSent24h],
           ["Paid online in 24 h", `${c.paid24h} · ${inr(c.paidPaise24h / 100)}`], ["Refunds waiting", c.refundsPending]] as [string, number | string][]).map(([k, v]) => (
          <div key={k} className="card p-4">
            <p className="text-xs text-ink-muted">{k}</p>
            <p className={`mt-1 text-xl font-semibold ${(k === "Messages failed" || k === "Refunds waiting") && Number(v) > 0 ? "text-danger" : ""}`}>{v}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="font-semibold">Messages that couldn&rsquo;t be sent</h2>
          <span className="text-sm text-ink-muted">after 5 tries over about 3 hours</span>
          {ops.failedMessages.length > 0 && (
            <button onClick={() => retry("all")} disabled={!!busy} className="btn-ghost ml-auto px-3 py-1.5 text-sm"><RefreshCw size={14} /> Retry all</button>
          )}
        </div>
        {ops.failedMessages.length === 0
          ? <p className="flex items-center gap-2 px-5 py-6 text-sm text-ink-muted"><CheckCircle2 size={16} className="text-moss" /> Nothing failed. Every message went out.</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-cream text-xs uppercase tracking-wider text-ink-muted">
                  <tr>{["To", "Message", "Error", "Created", ""].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {ops.failedMessages.map((m) => (
                    <tr key={m.id} className="border-t border-line align-top">
                      <td className="px-4 py-3"><span className="text-xs font-bold text-ink-muted">{m.channel}</span><br />{m.recipient}</td>
                      <td className="px-4 py-3">{m.subject ?? "SMS"}</td>
                      <td className="max-w-[260px] px-4 py-3 text-xs text-danger">{m.lastError}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{when(m.createdAt)}</td>
                      <td className="px-4 py-3"><button onClick={() => retry(m.id)} disabled={!!busy} className="btn-ghost px-3 py-1.5 text-sm">Retry</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-semibold">Refunds waiting</h2>
          <p className="text-sm text-ink-muted">Refunds are retried every 30 seconds. If you refund one yourself in the Razorpay Dashboard, record it here so the traveller is told.</p>
        </div>
        {ops.refundsWaiting.length === 0
          ? <p className="flex items-center gap-2 px-5 py-6 text-sm text-ink-muted"><CheckCircle2 size={16} className="text-moss" /> No refunds waiting.</p>
          : ops.refundsWaiting.map((r) => <RefundRow key={r.id} r={r} onDone={(m) => { onMsg(m); reload(); }} />)}
      </div>
    </div>
  );
}

function RefundRow({ r, onDone }: { r: OpsOverview["refundsWaiting"][number]; onDone: (m: { ok?: string; err?: string }) => void }) {
  const [open, setOpen] = useState(false);
  const [refundId, setRefundId] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      await api(`/admin/ops/payments/${r.id}/refunded`, { body: { refundId } });
      onDone({ ok: `${ref(r.bookingKind, r.bookingId)} marked refunded. The traveller gets an email.` });
    } catch (err) { onDone({ err: (err as Error).message }); setBusy(false); }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 first:border-t-0 text-sm">
      <AlertTriangle size={16} className="text-[#9A6A12]" />
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold">{ref(r.bookingKind, r.bookingId)} · {inr(r.amountPaise / 100)} <span className="font-normal text-ink-muted">· {r.provider} {r.paymentId}</span></p>
        <p className="text-xs text-ink-muted">Since {when(r.since)}{r.note ? ` · ${r.note}` : ""}</p>
      </div>
      {!open
        ? <button onClick={() => setOpen(true)} className="btn-ghost px-3 py-1.5 text-sm">Refunded by hand</button>
        : (
          <form onSubmit={save} className="flex flex-wrap items-center gap-2">
            <input className="input w-44 py-1.5 text-sm" placeholder="Refund ID (rfnd_...)" value={refundId} onChange={(e) => setRefundId(e.target.value)} aria-label="Refund ID" maxLength={60} />
            <button disabled={busy} className="btn-primary px-3 py-1.5 text-sm">Save</button>
          </form>
        )}
    </div>
  );
}

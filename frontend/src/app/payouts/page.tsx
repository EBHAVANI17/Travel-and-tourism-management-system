"use client";
import { useState } from "react";
import { Building2, CheckCircle2, Clock3, Hourglass, Landmark, Printer, Send, Smartphone, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import { date, paise } from "@/lib/format";
import type { EarningLine, EarningState, MyPayouts, Payout, PayoutAccount, PayoutDetail, PayoutMethod } from "@/lib/types";
import { useApiData } from "@/components/useApiData";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";

const METHODS: { v: PayoutMethod; label: string; hint: string; icon: LucideIcon }[] = [
  { v: "UPI", label: "UPI", hint: "India", icon: Smartphone },
  { v: "BANK_IN", label: "Indian bank", hint: "Account and IFSC", icon: Landmark },
  { v: "BANK_INT", label: "Bank elsewhere", hint: "IBAN and SWIFT", icon: Building2 },
];

function stateText(l: EarningLine): [string, string] {
  const s: Record<EarningState, [string, string]> = {
    UPCOMING: ["After the booking ends", "text-ink-muted"], TO_COMPLETE: ["Mark it completed to be paid", "text-[#9A6A12]"],
    WAITING: [`Due ${date(l.dueAt)}`, "text-ink-muted"], ON_HOLD: ["On hold, we'll contact you", "text-danger"],
    READY: ["Due now", "text-navy"], SENDING: ["Being sent", "text-navy"], PAID_OUT: ["Paid to you", "text-navy"],
  };
  return s[l.state];
}

export default function PayoutsPage() {
  const { data, error, reload } = useApiData<MyPayouts>("/payouts");
  const [ok, setOk] = useState("");
  const [editing, setEditing] = useState(false);
  if (error?.status === 403) return <PageHeader eyebrow="Payouts" title="Partners only" text="This area is for agencies, hotels and rental businesses." />;
  const n = data?.netPaise;
  return (
    <>
      <PageHeader eyebrow="For your business" title={<>Your <em>payouts</em></>}
        text={data ? `What travellers paid online${data.commissionPercent > 0 ? `, less Travvy's ${data.commissionPercent}% fee` : ""}. It's due ${data.holdDays === 0 ? "when" : `${data.holdDays} day${data.holdDays === 1 ? "" : "s"} after`} a booking ends, once you've marked it completed.` : undefined} />
      <section className="container mt-8 grid gap-8">
        <Alert kind="success">{ok}</Alert>
        <Alert>{error?.message}</Alert>
        {!data || !n ? !error && <Loading /> : <>
          {data.demo && <p className="rounded-2xl bg-sun/15 px-5 py-3 text-sm font-semibold text-[#7A5410]">Demo mode: these amounts come from the test checkout. No real money moves.</p>}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {([[Clock3, "Coming up", n.UPCOMING + n.TO_COMPLETE + n.WAITING + n.ON_HOLD], [Hourglass, "Due now", n.READY], [Send, "Being sent", n.SENDING], [CheckCircle2, "Paid to you", n.PAID_OUT]] as [LucideIcon, string, number][]).map(([Icon, l, v]) => (
              <div key={l} className="card p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-peach"><Icon size={18} /></span><p className="mt-4 text-sm text-ink-muted">{l}</p><p className="text-2xl font-semibold">{paise(v)}</p></div>
            ))}
          </div>

          <div className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">Where we send your money</h2>
                {data.account
                  ? <p className="mt-1 text-ink-soft"><strong>{data.account.masked}</strong> · {data.account.holder} · saved {date(data.account.updatedAt)}</p>
                  : <p className="mt-1 text-ink-soft">Add your bank account or UPI ID, or we can&rsquo;t pay you.</p>}
              </div>
              {!editing && <button onClick={() => { setEditing(true); setOk(""); }} className={data.account ? "btn-ghost" : "btn-primary"}>{data.account ? "Change" : "Add bank details"}</button>}
            </div>
            {editing && <AccountForm onCancel={() => setEditing(false)} onSaved={(a) => { setEditing(false); setOk(`Saved. We'll send your money to ${a.masked}.`); reload(); }} />}
          </div>

          <div>
            <h2 className="mb-3 text-2xl font-semibold">Payouts</h2>
            {data.payouts.length === 0 ? <p className="card p-8 text-ink-muted">No payouts yet. We&rsquo;ll email you each time we send one.</p>
              : <div className="grid gap-3">{data.payouts.map((p) => <PayoutRow key={p.id} p={p} />)}</div>}
          </div>

          <div>
            <h2 className="mb-3 text-2xl font-semibold">Online payments by booking</h2>
            {data.lines.length === 0 ? <p className="card p-8 text-ink-muted">Bookings that travellers pay for online will show here. Cash you take yourself doesn&rsquo;t.</p> : <Lines lines={data.lines} state />}
          </div>
        </>}
      </section>
    </>
  );
}

function Lines({ lines, state }: { lines: EarningLine[]; state?: boolean }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted"><tr>{["Booking", "Traveller paid", "Travvy fee", "You get", ...(state ? ["When"] : [])].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {lines.map((l) => {
            const [text, tone] = stateText(l);
            return (
              <tr key={l.paymentId} className="border-t border-line align-top">
                <td className="px-5 py-3"><strong>{l.reference}</strong><br /><span className="text-ink-muted">{l.item}</span></td>
                <td className="px-5 py-3">{paise(l.grossPaise)}<br /><span className="text-xs text-ink-muted">{date(l.paidAt)}</span></td>
                <td className="px-5 py-3 text-ink-muted">{l.commissionPaise ? `−${paise(l.commissionPaise)}` : "None"}</td>
                <td className="px-5 py-3 font-semibold">{paise(l.netPaise)}</td>
                {state && <td className={`px-5 py-3 font-semibold ${tone}`}>{text}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PayoutRow({ p }: { p: Payout }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useApiData<PayoutDetail>(open ? `/payouts/${p.id}` : null);
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="text-2xl font-semibold">{paise(p.netPaise)}</p>
        <div className="min-w-0 flex-1 basis-60 text-sm">
          <p className="font-semibold">{p.status === "PAID" ? `Sent ${date(p.closedAt ?? p.createdAt)} to ${p.masked}` : `Being sent to ${p.masked}`}</p>
          <p className="text-ink-muted">{p.bookings} booking{p.bookings === 1 ? "" : "s"}{p.reference ? ` · bank reference ${p.reference}` : ""}</p>
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn-ghost px-4 py-2">{open ? "Hide statement" : "Statement"}</button>
      </div>
      {open && (
        <div className="mt-4 grid gap-3">
          <Alert>{error?.message}</Alert>
          {data ? <>
            <Lines lines={data.lines} />
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><span>Travellers paid <strong>{paise(p.grossPaise)}</strong></span><span>Travvy fee <strong>{paise(p.commissionPaise)}</strong></span><span>You get <strong>{paise(p.netPaise)}</strong></span>
              <button onClick={() => window.print()} className="btn-ghost no-print ml-auto px-4 py-2"><Printer size={14} /> Print</button></p>
          </> : !error && <Loading />}
        </div>
      )}
    </div>
  );
}

function AccountForm({ onSaved, onCancel }: { onSaved: (a: PayoutAccount) => void; onCancel: () => void }) {
  const [method, setMethod] = useState<PayoutMethod>("UPI");
  const [f, setF] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label key={k} className="field">{label}<input className="input" required autoComplete="off" value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></label>
  );
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { onSaved(await api<PayoutAccount>("/payouts/account", { method: "PUT", body: { ...f, method } })); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <form onSubmit={save} className="mt-6 grid gap-5 border-t border-line pt-6">
      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-medium text-ink-soft">How should we pay you?</legend>
        {METHODS.map((m) => (
          <label key={m.v} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 focus-within:ring-4 focus-within:ring-navy/15 ${method === m.v ? "border-navy bg-navy-wash" : "border-line"}`}>
            <input type="radio" name="method" className="sr-only" checked={method === m.v} onChange={() => setMethod(m.v)} /><m.icon size={20} /><span><strong className="block text-sm">{m.label}</strong><span className="text-xs text-ink-muted">{m.hint}</span></span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {input("holder", "Account holder's name", { maxLength: 120 })}
        {method === "UPI" && input("upiId", "UPI ID", { placeholder: "name@bank" })}
        {method === "BANK_IN" && [input("accountNumber", "Account number", { inputMode: "numeric" }), input("ifsc", "IFSC", { placeholder: "HDFC0001234" })]}
        {method === "BANK_INT" && [input("accountNumber", "IBAN or account number"), input("swift", "SWIFT/BIC code"), input("bank", "Bank name", { maxLength: 120 })]}
        {input("password", "Your Travvy password", { type: "password", autoComplete: "current-password" })}
      </div>
      <p className="text-sm text-ink-muted">Stored encrypted. Only the Travvy admin who sends your money can see the full number, and we email you whenever this changes.</p>
      <Alert>{error}</Alert>
      <div className="flex gap-2.5"><button disabled={busy} className="btn-primary">{busy ? "Saving..." : "Save bank details"}</button><button type="button" onClick={onCancel} className="btn-ghost">Cancel</button></div>
    </form>
  );
}

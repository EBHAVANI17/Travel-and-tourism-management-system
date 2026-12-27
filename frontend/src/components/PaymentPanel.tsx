"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CreditCard, Loader2, Lock, RotateCcw, ShieldCheck, Smartphone, X } from "lucide-react";
import { inr } from "@/lib/format";
import { createOrder, demoPay, payConfig, razorpay } from "@/lib/payments";
import type { BookingKind, PayConfig, PayOrder, PaymentState } from "@/lib/types";
import { Alert } from "./Alert";

const PLACE: Record<BookingKind, string> = { PACKAGE: "to the agency", RENTAL: "at pick-up", STAY: "at check-in" };

/**
 * Online payment for one booking: shows what's paid, or offers to pay now. Pay-later stays possible, so this
 * never blocks a booking. `open` is true while the booking can still be paid (open and not yet started).
 */
export function PaymentPanel({ kind, bookingId, amount, payment, open, note, onChange }: {
  kind: BookingKind; bookingId: number; amount: number; payment?: PaymentState | null; open: boolean;
  /** extra line, e.g. the rental deposit still paid at the shop */
  note?: string; onChange: () => void;
}) {
  const [cfg, setCfg] = useState<PayConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState<PayOrder | null>(null);
  useEffect(() => { payConfig().then(setCfg); }, []);

  if (payment === "PAID") return (
    <Box tone="ok" icon={<ShieldCheck size={20} />} title={`Paid online: ${inr(amount)}`}>
      Nothing more to pay {PLACE[kind]}{note ? `, except ${note}` : ""}. If the booking is cancelled, the money comes back automatically.
    </Box>
  );
  if (payment === "REFUNDING") return (
    <Box tone="info" icon={<RotateCcw size={20} />} title="Refund on its way">
      Your online payment of {inr(amount)} is being refunded to the account you paid with. Banks usually take 5–7 working days.
    </Box>
  );
  if (payment === "REFUNDED") return (
    <Box tone="info" icon={<RotateCcw size={20} />} title={`Refunded: ${inr(amount)}`}>
      We&rsquo;ve sent the refund. Banks usually take 5–7 working days to show it.
    </Box>
  );
  if (!open || !cfg?.enabled) return null;

  async function start() {
    setBusy(true); setError("");
    try {
      const order = await createOrder(kind, bookingId);
      if (order.provider === "DEMO") { setDemo(order); return; }
      const done = await razorpay(order);
      if (done) onChange();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="no-print mt-6 rounded-3xl border border-moss/25 bg-white p-5 text-left">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-semibold">Pay now, or pay {PLACE[kind]}</p>
          <p className="mt-1 text-sm text-ink-muted">UPI, cards and netbanking. If the booking is cancelled, you get the money back automatically.</p>
        </div>
        <button onClick={start} disabled={busy} className="btn-primary shrink-0">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />} Pay {inr(amount)} securely
        </button>
      </div>
      {cfg.provider === "DEMO" && <p className="mt-3 text-xs font-semibold text-[#9A6A12]">Demo mode: this is a test checkout and no real money moves.</p>}
      <Alert>{error}</Alert>
      <AnimatePresence>{demo && <DemoCheckout order={demo} onClose={() => setDemo(null)} onPaid={() => { setDemo(null); onChange(); }} />}</AnimatePresence>
    </div>
  );
}

function Box({ tone, icon, title, children }: { tone: "ok" | "info"; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div role="status" className={`mt-6 flex gap-3 rounded-3xl p-5 text-left ${tone === "ok" ? "bg-moss-wash" : "bg-cream"}`}>
      <span className="mt-0.5 text-moss">{icon}</span>
      <div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-ink-soft">{children}</p></div>
    </div>
  );
}

/** Stand-in for Razorpay Checkout when the server runs the demo gateway. */
function DemoCheckout({ order, onClose, onPaid }: { order: PayOrder; onClose: () => void; onPaid: () => void }) {
  const [method, setMethod] = useState<"UPI" | "CARD">("UPI");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const payRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    payRef.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [busy, onClose]);

  async function pay() {
    setBusy(true); setError("");
    try { await demoPay(order); onPaid(); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] grid place-items-center bg-ink/50 p-4 backdrop-blur-sm" onClick={() => !busy && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="demo-pay-title" initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, opacity: 0 }}
        onClick={(e) => e.stopPropagation()} className="w-full max-w-sm overflow-hidden rounded-3xl bg-paper shadow-lift">
        <div className="flex items-start justify-between gap-3 bg-moss px-6 py-5 text-paper">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-lime">Demo checkout · no real money</p>
            <h2 id="demo-pay-title" className="mt-1 text-2xl font-semibold">{inr(order.amountPaise / 100)}</h2>
            <p className="mt-0.5 text-sm text-paper/80">{order.reference}</p>
          </div>
          <button onClick={onClose} disabled={busy} aria-label="Close" className="rounded-full p-1.5 hover:bg-paper/15"><X size={18} /></button>
        </div>
        <div className="grid gap-4 p-6">
          <p className="text-sm text-ink-muted">{order.description}</p>
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Payment method</legend>
            {([["UPI", "UPI", Smartphone], ["CARD", "Card", CreditCard]] as const).map(([v, l, I]) => (
              <label key={v} className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-semibold ${method === v ? "border-moss bg-moss-wash text-moss" : "border-line bg-white"}`}>
                <input type="radio" name="method" className="sr-only" checked={method === v} onChange={() => setMethod(v)} /><I size={16} /> {l}
              </label>
            ))}
          </fieldset>
          <p className="rounded-2xl bg-cream px-4 py-3 text-xs text-ink-soft">
            {method === "UPI" ? "In production you'd approve this in your UPI app (GPay, PhonePe, Paytm…)." : "In production you'd enter your card details on Razorpay's secure page."}
          </p>
          <Alert>{error}</Alert>
          <button ref={payRef} onClick={pay} disabled={busy} className="btn-primary w-full py-3.5">
            {busy ? <><Loader2 size={16} className="animate-spin" /> Paying…</> : <>Pay {inr(order.amountPaise / 100)}</>}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted"><Lock size={12} /> Verified by Travvy&rsquo;s server before it counts</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

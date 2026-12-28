import { api } from "./api";
import type { BookingKind, PayConfig, PayOrder, PaymentResult } from "./types";

let config: Promise<PayConfig> | null = null;
/** Whether online payment is switched on (cached for the page's lifetime). */
export function payConfig() {
  config ??= api<PayConfig>("/payments/config").catch(() => ({ enabled: false }));
  return config;
}

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: { error?: { description?: string } }) => void): void };
declare global { interface Window { Razorpay?: RazorpayCtor } }

function loadRazorpay(): Promise<RazorpayCtor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Checkout didn't load.")));
    s.onerror = () => reject(new Error("Couldn't reach the payment page. Check your connection and try again."));
    document.body.appendChild(s);
  });
}

export const createOrder = (kind: BookingKind, bookingId: number) => api<PayOrder>("/payments/orders", { body: { kind, bookingId } });

export const verify = (orderId: string, paymentId: string, signature: string) =>
  api<PaymentResult>("/payments/verify", { body: { orderId, paymentId, signature } });

/** Demo gateway only: get a signed "payment", then verify it exactly like a real one. */
export async function demoPay(order: PayOrder) {
  const r = await api<{ orderId: string; paymentId: string; signature: string }>("/payments/demo/pay", { body: { orderId: order.orderId } });
  return verify(r.orderId, r.paymentId, r.signature);
}

/** Opens Razorpay Checkout; resolves when the payment is verified by our server, or null if the traveller closed it. */
export async function razorpay(order: PayOrder): Promise<PaymentResult | null> {
  const Razorpay = await loadRazorpay();
  return new Promise((resolve, reject) => {
    const rp = new Razorpay({
      key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency,
      name: "Travvy", description: `${order.reference} · ${order.description}`.slice(0, 250),
      prefill: { name: order.name, email: order.email, contact: order.contact ?? undefined },
      theme: { color: "#03233A" },
      handler: (r: RazorpayResponse) => verify(r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature).then(resolve, reject),
      modal: { ondismiss: () => resolve(null) },
    });
    rp.on("payment.failed", (r) => reject(new Error(r.error?.description ?? "The payment didn't go through. You weren't charged.")));
    rp.open();
  });
}

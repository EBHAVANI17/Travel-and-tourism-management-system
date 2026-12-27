import { RotateCcw, ShieldCheck } from "lucide-react";
import type { PaymentState } from "@/lib/types";

const LABEL: Record<PaymentState, string> = { PAID: "Paid online", REFUNDING: "Refunding", REFUNDED: "Refunded" };

export function PaymentChip({ payment }: { payment?: PaymentState | null }) {
  if (!payment) return null;
  const paid = payment === "PAID";
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${paid ? "bg-moss text-paper" : "bg-cream text-ink-soft"}`}>
      {paid ? <ShieldCheck size={12} /> : <RotateCcw size={12} />} {LABEL[payment]}
    </span>
  );
}

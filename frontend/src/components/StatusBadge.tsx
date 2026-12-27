import clsx from "clsx";
import type { BookingStatus } from "@/lib/types";

const styles: Record<string, string> = {
  PENDING: "bg-sun/15 text-[#9A6A12]",
  CONFIRMED: "bg-moss-wash text-moss",
  COMPLETED: "bg-[#E6ECF7] text-[#3C5A99]",
  CANCELLED: "bg-danger/10 text-danger",
  LIVE: "bg-moss-wash text-moss",
  HIDDEN: "bg-line text-ink-muted",
};

export function StatusBadge({ status }: { status: BookingStatus | "LIVE" | "HIDDEN" }) {
  return <span className={clsx("inline-block rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide", styles[status])}>{status}</span>;
}

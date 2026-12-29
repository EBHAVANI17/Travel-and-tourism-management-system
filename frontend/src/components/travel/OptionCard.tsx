import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight, BadgeCheck, Navigation } from "lucide-react";
import type { TravelOption } from "@/lib/types";
import { MODE, fare, mins } from "@/lib/explore";

/** One way of travelling, with its time and, when we know one, its price. */
export function OptionCard({ o, best, why, href, currency }: { o: TravelOption; best: boolean; why?: string; href: string; currency?: string }) {
  const M = MODE[o.mode];
  const price = fare(o, currency);
  return (
    <li className={clsx("rounded-3xl border p-4 transition", best ? "border-navy bg-navy-wash/60" : "border-line bg-white")}>
      <div className="flex flex-wrap items-center gap-4">
        <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", best ? "bg-navy text-paper" : "bg-mist text-ink")}><M.icon size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">{o.label}
            {best && <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2 py-0.5 text-[11px] font-bold"><BadgeCheck size={12} /> Best way</span>}
          </p>
          <p className="text-sm text-ink-muted">
            {o.perDay ? `Ride ~${mins(o.minutes)}` : `~${mins(o.minutes)}`}
            {o.vehicles > 1 && !o.perDay ? ` · ${o.vehicles} ${o.mode === "CAR" ? "cars" : "vehicles"} for your group` : ""}
            {o.fromStation && o.toStation ? ` · ${o.fromStation.replace(" Metro Station", "")} → ${o.toStation.replace(" Metro Station", "")}` : ""}
          </p>
        </div>
        <div className="text-right">
          {price && <p className="text-lg font-semibold">{price}</p>}
          {price && o.mode !== "WALK" && !o.perDay && <p className="text-[11px] text-ink-muted">{o.mode === "METRO" ? "total, all tickets" : "estimate"}</p>}
        </div>
      </div>
      {(best && why) || o.notes ? (
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-line/70 pt-3">
          <p className="min-w-0 flex-1 basis-60 text-sm text-ink-soft">{best && why ? <strong className="text-ink">{why} </strong> : null}{o.notes}</p>
          {o.mode === "SCOOTER" ? (
            <Link href="/rentals?type=SCOOTER" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-navy hover:text-navy">
              <M.icon size={13} /> Find a scooter
            </Link>
          ) : (
            <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-navy hover:text-navy">
              <Navigation size={13} /> {M.verb} <ArrowUpRight size={12} />
            </a>
          )}
        </div>
      ) : null}
    </li>
  );
}

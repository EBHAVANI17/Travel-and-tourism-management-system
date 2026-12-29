"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IdCard, Users } from "lucide-react";
import clsx from "clsx";
import type { VehicleType } from "@/lib/types";
import { Price } from "../Currency";
import { VehicleArt } from "./VehicleArt";

export interface Ride { id: number; shopId: number; shop: string; type: VehicleType; model: string; seats: number; perDay: number; licence: boolean; }
const GROUPS: { label: string; types: VehicleType[] }[] = [
  { label: "Scooters", types: ["SCOOTER"] },
  { label: "Bikes", types: ["MOTORBIKE"] },
  { label: "Cars", types: ["CAR", "CAR_WITH_DRIVER"] },
];

export function RentalTabs({ rides }: { rides: Ride[] }) {
  const groups = GROUPS.map((g) => ({ ...g, rides: rides.filter((r) => g.types.includes(r.type)) })).filter((g) => g.rides.length);
  // "All" shows one of each kind first
  const firsts = rides.filter((r, i) => rides.findIndex((x) => x.type === r.type) === i);
  groups.unshift({ label: "All", types: [], rides: [...firsts, ...rides.filter((r) => !firsts.includes(r))] });
  const [at, setAt] = useState(0);
  const g = groups[at];
  return (
    <>
      <div role="tablist" aria-label="Type of vehicle" className="mt-6 inline-flex rounded-full bg-navy-wash p-1">
        {groups.map((x, i) => (
          <button key={x.label} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)}
            className={clsx("min-h-11 rounded-full px-5 text-sm font-semibold transition", i === at ? "bg-orange text-ink" : "text-ink-soft hover:text-ink")}>{x.label}</button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.ul key={g.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}
          className="-mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0">
          {g.rides.slice(0, 4).map((r, i) => (
            <li key={r.id} className="group card flex w-[78%] max-w-[300px] shrink-0 snap-center flex-col p-5 transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-lift lg:w-auto">
              <div className={clsx("grid h-40 place-items-center overflow-hidden rounded-2xl", i % 2 ? "bg-navy-wash" : "bg-peach/60")}>
                <VehicleArt type={r.type} className="w-[78%] transition duration-500 ease-out group-hover:scale-105" />
              </div>
              <h3 className="mt-5 text-lg font-semibold leading-snug">{r.model}</h3>
              <p className="mt-1 text-sm text-ink-muted">{r.shop}</p>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                <span className="inline-flex items-center gap-1.5"><Users size={15} strokeWidth={1.6} /> {r.seats} seats</span>
                <span className="inline-flex items-center gap-1.5"><IdCard size={15} strokeWidth={1.6} /> {r.licence ? "Licence needed" : "Driver included"}</span>
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                <p className="text-sm text-ink-muted"><span className="text-lg font-semibold text-ink"><Price amount={r.perDay} /></span> a day</p>
                <Link href={`/rentals/shops/${r.shopId}`} aria-label={`Reserve ${r.model} at ${r.shop}`} className="btn-primary min-h-11 px-5">Reserve</Link>
              </div>
            </li>
          ))}
        </motion.ul>
      </AnimatePresence>
    </>
  );
}

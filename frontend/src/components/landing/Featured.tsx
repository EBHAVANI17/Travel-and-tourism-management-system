"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import type { PackageCard as P } from "@/lib/types";
import { PackageCard } from "../PackageCard";

export function Featured({ trips, categories }: { trips: P[]; categories: string[] }) {
  const [cat, setCat] = useState("");
  const shown = trips.filter((t) => !cat || t.category === cat);
  const pills = categories.filter((c) => trips.some((t) => t.category === c));
  return (
    <section id="trips" className="container pt-16 lg:pt-[104px]">
      <SectionHead title={<>Trips worth <em>taking the days off</em> for</>} href={cat ? `/packages?category=${encodeURIComponent(cat)}` : "/packages"} />
      <div role="group" aria-label="Filter trips by style" className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {["", ...pills].map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
            className={clsx("min-h-11 shrink-0 rounded-full border px-5 text-sm font-semibold transition", cat === c ? "border-orange bg-orange text-ink" : "border-line bg-paper text-ink-soft hover:border-navy")}>{c || "All trips"}</button>
        ))}
      </div>
      <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.slice(0, 3).map((p) => (
            <motion.div key={p.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
              className="w-[83%] max-w-sm shrink-0 snap-center lg:w-auto lg:max-w-none"><PackageCard p={p} /></motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

export function SectionHead({ title, text, href, link = "View all" }: { title: React.ReactNode; text?: string; href?: string; link?: string }) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div className="max-w-2xl"><h2 className="text-3xl leading-[1.12] lg:text-[2.75rem]">{title}</h2>{text && <p className="mt-3 text-ink-soft">{text}</p>}</div>
      {href && <Link href={href} className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">{link} <ArrowRight size={16} className="transition group-hover:translate-x-1" /></Link>}
    </div>
  );
}

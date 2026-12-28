"use client";
import Image from "next/image";
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import clsx from "clsx";
import type { PackageCard, Review } from "@/lib/types";
import { img } from "@/lib/format";
import { Stars } from "../Stars";

/** Two rows that drift in opposite directions. They stop on hover, on focus, with the button, and when reduced motion is on. */
export function ReviewRows({ items, trips }: { items: Review[]; trips: PackageCard[] }) {
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;
  const photo = (r: Review) => trips.find((t) => t.id === r.packageId)?.imageUrl;
  const drift = items.length >= 6;
  const half = Math.ceil(items.length / 2);
  const rows = drift ? [items.slice(0, half), items.slice(half)] : [items];
  return (
    <section id="reviews" className="overflow-hidden pt-16 lg:pt-[104px]">
      <div className="container flex items-end justify-between gap-6">
        <h2 className="text-3xl leading-[1.12] lg:text-[2.75rem]"><em>Told by the people</em> who went</h2>
        {drift && <button type="button" onClick={() => setPaused(!paused)} className="btn-ghost min-h-11 shrink-0 motion-reduce:hidden">{paused ? <><Play size={15} /> Play</> : <><Pause size={15} /> Pause</>}</button>}
      </div>
      {drift ? (
        <div className="mt-8 grid gap-5" tabIndex={-1}>
          {rows.map((row, i) => (
            <div key={i} className={clsx("group/row overflow-hidden motion-reduce:overflow-x-auto", i === 1 && "lg:-ml-24")}>
              <div className={clsx("flex w-max group-hover/row:[animation-play-state:paused] group-focus-within/row:[animation-play-state:paused]", i ? "animate-marquee-back" : "animate-marquee", paused && "[animation-play-state:paused]")}>
                {/* the row twice over (and long enough for wide screens), so the loop has no seam */}
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex" aria-hidden={copy === 1}>
                    {[...row, ...row].map((r, j) => <Card key={j} r={r} photo={photo(r)} hidden={copy === 0 && j >= row.length} />)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="container mt-8 flex flex-wrap gap-y-5">{items.map((r) => <Card key={r.id} r={r} photo={photo(r)} />)}</div>
      )}
    </section>
  );
}

function Card({ r, photo, hidden }: { r: Review; photo?: string; hidden?: boolean }) {
  return (
    <figure aria-hidden={hidden || undefined} className="mr-5 flex w-[310px] shrink-0 overflow-hidden rounded-3xl border border-line bg-paper sm:w-[460px]">
      {photo && <span className="relative hidden w-[130px] shrink-0 sm:block"><Image src={img(photo, 400)} alt="" fill sizes="130px" className="object-cover" /></span>}
      <span className="flex flex-1 flex-col p-5">
        <Stars value={r.rating} />
        <blockquote className="mt-3 line-clamp-4 text-[15px] leading-relaxed text-ink-soft">&ldquo;{r.comment}&rdquo;</blockquote>
        <figcaption className="mt-auto pt-4 text-sm"><strong className="font-semibold">{r.authorName}</strong><span className="block text-ink-muted">{r.packageName}</span></figcaption>
      </span>
    </figure>
  );
}

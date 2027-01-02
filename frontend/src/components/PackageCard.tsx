import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import type { PackageCard as P } from "@/lib/types";
import { img, inr, nights, rating } from "@/lib/format";
import { Price } from "./Currency";
import { SaveButton } from "./SaveButton";

/** `query` carries the searched date and group size to the trip page. */
export function PackageCard({ p, priority = false, query = "" }: { p: P; priority?: boolean; query?: string }) {
  const href = `/packages/${p.id}${query}`;
  return (
    <article className="group card relative flex h-full flex-col overflow-hidden transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-lift">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden>
        <Image src={img(p.imageUrl, 900)} alt="" fill sizes="(max-width: 768px) 85vw, 400px" priority={priority}
               className="object-cover transition duration-500 ease-out group-hover:scale-105" />
        <span className="absolute left-4 top-4 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold">{p.category}</span>
      </Link>
      <SaveButton className="absolute right-4 top-4" item={{ key: `trip-${p.id}`, kind: "Trip", title: p.name, sub: `${p.location} · ${p.durationDays} days`, image: p.imageUrl, price: `${inr(p.price)} per person`, href: `/packages/${p.id}` }} />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-semibold leading-snug"><Link href={href}>{p.name}</Link></h3>
          <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-sm font-semibold"><Star size={14} className="text-sun" fill="currentColor" />{rating(p.ratingAvg, p.ratingCount)}{p.ratingCount > 0 && <span className="font-normal text-ink-muted">({p.ratingCount})</span>}</span>
        </div>
        <p className="mt-1.5 text-sm font-medium text-ink-soft">{p.durationDays} days, {nights(p.durationDays)} nights · {p.startFrom && <>{p.startFrom.split(",")[0]} to </>}{p.location}</p>
        <p className="mt-2 text-sm text-ink-muted">{p.summary}</p>
        <div className="mt-auto flex items-center justify-between pt-6">
          <p className="text-sm text-ink-muted"><span className="text-xl font-semibold text-ink"><Price amount={p.price} /></span> per person</p>
          <Link href={href} className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition group-hover:border-navy group-hover:bg-navy group-hover:text-paper" aria-label={`View ${p.name}`}>
            <ArrowRight size={18} strokeWidth={1.7} className="transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

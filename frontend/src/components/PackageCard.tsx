import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Star } from "lucide-react";
import type { PackageCard as P } from "@/lib/types";
import { img, inr, nights, rating } from "@/lib/format";

export function PackageCard({ p, priority = false }: { p: P; priority?: boolean }) {
  return (
    <article className="group card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1.5 hover:shadow-lift">
      <Link href={`/packages/${p.id}`} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden>
        <Image src={img(p.imageUrl, 800)} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" priority={priority}
               className="object-cover transition duration-700 group-hover:scale-110" />
        <span className="absolute left-4 top-4 rounded-full bg-paper/90 px-3 py-1 text-xs font-semibold backdrop-blur">{p.category}</span>
        <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-lime backdrop-blur">
          <Star size={12} fill="currentColor" /> {rating(p.ratingAvg, p.ratingCount)}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-3 text-xs font-medium text-ink-muted">
          <span className="inline-flex items-center gap-1"><MapPin size={13} /> {p.location}</span>
          <span className="inline-flex items-center gap-1"><Clock size={13} /> {p.durationDays}D/{nights(p.durationDays)}N</span>
        </p>
        <h3 className="mt-2 text-lg font-semibold leading-snug">
          <Link href={`/packages/${p.id}`} className="hover:text-moss">{p.name}</Link>
        </h3>
        <p className="mt-1.5 text-sm text-ink-muted">{p.summary}</p>
        <div className="mt-auto flex items-end justify-between pt-5">
          <p className="text-sm text-ink-muted">from <span className="block text-xl font-bold text-ink">{inr(p.price)}</span><span className="text-xs">per person</span></p>
          <Link href={`/packages/${p.id}`} className="grid h-11 w-11 place-items-center rounded-full bg-lime text-ink transition group-hover:rotate-45" aria-label={`View ${p.name}`}>
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}

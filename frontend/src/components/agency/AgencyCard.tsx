import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, MapPin, Navigation, Star } from "lucide-react";
import type { AgencyCard as A } from "@/lib/types";
import { img, rating } from "@/lib/format";
import { Price } from "../Currency";

const few = (list: string[]) => list.slice(0, 3).map((x) => x.split(",")[0]).join(", ") + (list.length > 3 ? ` +${list.length - 3}` : "");

export function AgencyCard({ a, query = "" }: { a: A; query?: string }) {
  return (
    <article className="group card relative flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative h-36 bg-navy-wash">
        {a.imageUrl ? <Image src={img(a.imageUrl, 800)} alt="" fill sizes="(max-width: 768px) 92vw, 400px" className="object-cover" /> : <Building2 size={36} strokeWidth={1.3} className="absolute inset-0 m-auto text-navy" aria-hidden />}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl leading-snug"><Link href={`/agencies/${a.id}${query}`} className="after:absolute after:inset-0">{a.name}</Link></h2>
          <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-sm font-semibold"><Star size={14} className="text-sun" fill="currentColor" aria-hidden />{rating(a.ratingAvg, a.ratingCount)}</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
          {a.city && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden /> {a.city}, {a.country}</span>}
          {a.verified && <span className="inline-flex items-center gap-1 font-semibold"><BadgeCheck size={14} aria-hidden /> Verified</span>}
        </p>
        {a.trips > 0 && <p className="mt-3 flex items-start gap-2 text-sm"><Navigation size={15} className="mt-0.5 shrink-0" aria-hidden />
          <span>{a.startsFrom.length > 0 && <>{few(a.startsFrom)} <ArrowRight size={13} className="inline" aria-label="to" /> </>}{few(a.goesTo)}</span></p>}
        <p className="mt-auto flex items-center justify-between pt-5 text-sm text-ink-muted">
          <span>{a.trips === 0 ? "No trips listed yet" : `${a.trips} trip${a.trips === 1 ? "" : "s"}`}</span>
          {a.fromPrice != null && <span>from <strong className="text-base font-semibold text-ink"><Price amount={a.fromPrice} /></strong></span>}
        </p>
      </div>
    </article>
  );
}

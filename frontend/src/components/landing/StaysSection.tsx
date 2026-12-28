import Link from "next/link";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import clsx from "clsx";
import { serverGet } from "@/lib/server-api";
import type { HotelCard, NearbyStays, StartPoint } from "@/lib/types";
import { img, inr } from "@/lib/format";
import { KIND } from "@/lib/stays";
import { Reveal } from "../Motion";
import { SaveButton } from "../SaveButton";
import { SectionHead } from "./Featured";

/** Up to five stays: the first one large, the rest beside it. */
export async function StaysSection({ from }: { from?: StartPoint }) {
  if (!from) return null;
  const data = await serverGet<NearbyStays>(`/stays/nearby?lat=${from.lat}&lng=${from.lng}&radiusKm=25&guests=2`, 300);
  // a verified stay with a photo leads
  const hotels = [...(data?.hotels ?? [])].sort((a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl) || Number(b.verified) - Number(a.verified)).slice(0, 5);
  if (hotels.length === 0) return null;
  const rest = hotels.slice(1);
  return (
    <section id="stays" className="container pt-16 lg:pt-[104px]">
      <SectionHead title={<>Sleep <em>close to it all</em></>} text={`Hotels, homestays and hostels in ${from.city}, with the total for your dates before you book.`} href="/stays" />
      <Reveal className={clsx("-mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:gap-6 lg:overflow-visible lg:px-0", rest.length > 0 && "lg:grid-cols-2")}>
        <div className="w-[83%] shrink-0 snap-center lg:w-auto"><Stay h={hotels[0]} large /></div>
        {rest.length > 0 && (
          <div className={clsx("contents lg:grid lg:gap-6", rest.length > 2 ? "lg:grid-cols-2" : "lg:grid-cols-1")}>
            {rest.map((h) => <div key={h.id} className="w-[83%] shrink-0 snap-center lg:w-auto"><Stay h={h} wide={rest.length <= 2} /></div>)}
          </div>
        )}
      </Reveal>
    </section>
  );
}

function Stay({ h, large, wide }: { h: HotelCard; large?: boolean; wide?: boolean }) {
  const K = KIND[h.kind];
  return (
    <article className={clsx("group card relative flex h-full flex-col overflow-hidden transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-lift", wide && "lg:flex-row")}>
      <Link href={`/stays/hotels/${h.id}`} tabIndex={-1} aria-hidden
        className={clsx("relative block aspect-[4/3] shrink-0 overflow-hidden bg-navy-wash", large && "lg:aspect-auto lg:min-h-[340px] lg:flex-1", wide && "lg:aspect-auto lg:min-h-[230px] lg:w-[46%]")}>
        {/* partner photos can be on any host, so a plain img (not next/image) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {h.imageUrl ? <img src={img(h.imageUrl, 1000)} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105" />
          : <span className="absolute inset-0 grid place-items-center"><K.icon size={44} strokeWidth={1.2} /></span>}
        <span className="absolute left-4 top-4 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold">{h.kindLabel}</span>
      </Link>
      <SaveButton className={clsx("absolute top-4", wide ? "right-4 lg:left-[calc(46%-60px)] lg:right-auto" : "right-4")}
        item={{ key: `stay-${h.id}`, kind: "Stay", title: h.name, sub: `${h.kindLabel} · ${h.city}`, image: h.imageUrl, price: h.fromPerNight ? `from ${inr(h.fromPerNight)} a night` : "See rooms", href: `/stays/hotels/${h.id}` }} />
      <div className="flex flex-1 flex-col p-6 lg:grow-0 lg:basis-auto lg:[.lg\:flex-row_&]:grow">
        <h3 className={clsx("font-semibold leading-snug", large ? "text-2xl" : "text-xl")}><Link href={`/stays/hotels/${h.id}`}>{h.name}</Link></h3>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm text-ink-muted"><MapPin size={15} strokeWidth={1.6} className="mt-0.5 shrink-0" />{h.address}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
          {!!h.stars && <span className="inline-flex items-center gap-1"><Star size={14} className="text-sun" fill="currentColor" /> {h.stars}-star hotel</span>}
          {h.verified && <span className="inline-flex items-center gap-1"><BadgeCheck size={15} strokeWidth={1.7} /> Verified</span>}
        </p>
        {!!h.fromPerNight && <p className="mt-auto pt-4 text-sm text-ink-muted">from <span className="text-xl font-semibold text-ink">{inr(h.fromPerNight)}</span> a night</p>}
      </div>
    </article>
  );
}

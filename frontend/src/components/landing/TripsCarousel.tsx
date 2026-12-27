"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import type { PackageCard } from "@/lib/types";
import { img, inr, rating } from "@/lib/format";
import { Reveal } from "../Motion";
import { ContactCard } from "./ContactCard";

export function TripsCarousel({ trips }: { trips: PackageCard[] }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => track.current?.scrollBy({ left: dir * 320, behavior: "smooth" });

  return (
    <section id="trips" className="px-3 sm:px-5">
      <div className="rounded-[2.5rem] bg-paper px-6 py-16 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Trending trips</p>
          <div className="flex gap-2">
            <button onClick={() => scroll(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-line hover:bg-cream" aria-label="Previous trips"><ArrowLeft size={16} /></button>
            <button onClick={() => scroll(1)} className="grid h-10 w-10 place-items-center rounded-full border border-line hover:bg-cream" aria-label="Next trips"><ArrowRight size={16} /></button>
          </div>
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div ref={track} className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {trips.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.08} className="w-[280px] shrink-0 snap-start">
                <article className="group">
                  <Link href={`/packages/${p.id}`} className="relative block h-56 overflow-hidden rounded-3xl">
                    <Image src={img(p.imageUrl, 600)} alt={p.name} fill sizes="280px" className="object-cover transition duration-700 group-hover:scale-110" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-paper/90 px-3 py-1 text-xs font-semibold backdrop-blur">{p.category}</span>
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2 py-1 text-xs font-semibold text-lime"><Star size={11} fill="currentColor" />{rating(p.ratingAvg, p.ratingCount)}</span>
                  </Link>
                  <h3 className="mt-4 text-lg font-semibold leading-snug">{p.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{p.summary}</p>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-semibold">{inr(p.price)} <span className="font-normal text-ink-muted">/ person</span></span>
                    <Link href={`/packages/${p.id}`} className="inline-flex items-center gap-1 text-ink-soft hover:text-moss">View trip <ArrowRight size={14} /></Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="flex flex-col gap-6">
            <Reveal>
              <h2 className="text-4xl font-semibold leading-tight">Real trips. Real people. <span className="text-moss">Better</span> journeys.</h2>
              <p className="mt-4 text-ink-soft">Every trip shows the full itinerary, what&rsquo;s included and reviews from travellers who actually went.</p>
              <Link href="/packages" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold hover:text-moss">View all trips <ArrowRight size={14} /></Link>
            </Reveal>
            <Reveal delay={0.1}><ContactCard /></Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

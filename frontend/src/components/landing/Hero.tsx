"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Leaf, Search } from "lucide-react";
import type { Home } from "@/lib/types";
import { img, inr } from "@/lib/format";
import { CountUp } from "../Motion";

const HERO = "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944";

export function Hero({ data }: { data: Home }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const reduce = useReducedMotion();
  const floating = data.featured.slice(0, 3);
  const stats = [
    { v: data.stats.packages, label: "Curated trips" },
    { v: data.stats.destinations, label: "States covered" },
    { v: data.stats.travellers, label: "Travellers booked" },
    { v: data.stats.reviews, label: "Verified reviews" },
  ];
  const fade = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.1 * i, ease: [0.2, 0.7, 0.2, 1] } });

  return (
    <section className="px-3 pt-[88px] sm:px-5">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-paper">
        {/* photo, faded into the page on the left */}
        <div className="absolute inset-y-0 right-0 hidden w-[62%] lg:block" aria-hidden>
          <Image src={img(HERO, 1800)} alt="" fill priority sizes="62vw" className="animate-zoom object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper/70 to-transparent" />
        </div>

        <div className="relative grid min-h-[calc(100vh-110px)] grid-cols-1 items-center gap-10 px-6 py-14 sm:px-10 lg:grid-cols-[1fr_1fr] lg:px-14">
          <div className="min-w-0 max-w-xl">
            <motion.p {...fade(0)} className="eyebrow"><Leaf size={13} /> Your travel companion across India</motion.p>
            <motion.h1 {...fade(1)} className="mt-6 text-5xl font-semibold leading-[1.04] sm:text-6xl lg:text-[4.4rem]">
              Explore India,<br /><span className="text-moss">Travel</span> Smarter.
            </motion.h1>
            <motion.p {...fade(2)} className="mt-6 max-w-md text-lg text-ink-soft">
              Hand-picked trips from verified local agencies, honest all-in prices, and day-by-day guidance from the first idea to the ride home.
            </motion.p>
            <motion.form {...fade(3)} role="search" className="mt-8 flex max-w-md items-center gap-2 rounded-full border border-line bg-white p-1.5 shadow-soft"
              onSubmit={(e) => { e.preventDefault(); router.push(`/packages${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}>
              <Search size={18} className="ml-3 shrink-0 text-ink-muted" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Where do you want to go?" aria-label="Destination"
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-[15px] outline-none placeholder:text-ink-muted/70" />
              <button className="btn-primary py-2.5">Search <ArrowRight size={16} /></button>
            </motion.form>
            <motion.div {...fade(4)} className="mt-6 flex flex-wrap gap-2">
              {data.categories.map((c) => <Link key={c} href={`/packages?category=${encodeURIComponent(c)}`} className="chip py-1.5 text-xs">{c}</Link>)}
            </motion.div>

            <motion.dl {...fade(5)} className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="rounded-2xl border border-line bg-paper/80 px-4 py-4 text-center backdrop-blur">
                  <dd className="text-2xl font-semibold text-moss"><CountUp value={s.v} /></dd>
                  <dt className="mt-1 text-xs text-ink-muted">{s.label}</dt>
                </div>
              ))}
            </motion.dl>
          </div>

          {/* floating trip cards over the photo */}
          <div className="relative hidden h-[520px] lg:block" aria-hidden>
            {floating.map((p, i) => (
              <motion.div key={p.id}
                initial={reduce ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.15, duration: 0.8 }}
                className={["absolute right-4 top-6", "absolute right-24 top-[42%]", "absolute right-2 bottom-6"][i]}>
                <Link href={`/packages/${p.id}`} tabIndex={-1}
                  className="flex w-72 animate-bob items-center gap-3 rounded-2xl border border-white/60 bg-paper/85 p-2.5 pr-4 shadow-lift backdrop-blur-md transition hover:bg-paper"
                  style={{ animationDelay: `${-i * 2}s` }}>
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                    <Image src={img(p.imageUrl, 200)} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate text-sm">{p.name}</strong>
                    <span className="block text-xs text-ink-muted">{p.location} · {p.durationDays} days</span>
                    <span className="text-xs font-semibold text-moss">from {inr(p.price)}</span>
                  </span>
                </Link>
              </motion.div>
            ))}
            <Link href="/packages" className="absolute bottom-10 left-[4%] flex items-center gap-3 text-sm font-medium text-paper drop-shadow" tabIndex={-1}>
              <span className="grid h-14 w-14 place-items-center rounded-full bg-paper text-ink shadow-lift transition hover:scale-110"><ArrowRight size={20} /></span>
              Explore all trips
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

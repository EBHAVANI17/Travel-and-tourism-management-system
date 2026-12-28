"use client";
import Image from "next/image";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { BadgeCheck, IndianRupee, MessageSquareQuote, RotateCcw } from "lucide-react";
import type { StartPoint } from "@/lib/types";
import { img } from "@/lib/format";
import { PHOTO } from "@/lib/photos";
import { SearchPill } from "./SearchPill";

const EASE = [0.2, 0.7, 0.2, 1] as const;

export function Hero({ startPoints }: { startPoints: StartPoint[] }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const still = reduce ? 0 : 1;
  const bg = useTransform(scrollYProgress, [0, 1], [0, 90 * still]);
  const a = useTransform(scrollYProgress, [0, 1], [0, -40 * still]);
  const b = useTransform(scrollYProgress, [0, 1], [0, -95 * still]);
  const c = useTransform(scrollYProgress, [0, 1], [0, -60 * still]);
  const rise = (delay: number) => (reduce ? {} : { initial: { y: "110%" }, animate: { y: 0 }, transition: { duration: 0.55, delay, ease: EASE } });
  const fade = (delay: number, y = 16) => (reduce ? {} : { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: EASE } });

  return (
    <>
      <section ref={ref} className="relative overflow-hidden">
        <motion.div style={{ y: bg }} className="absolute inset-x-0 -top-10 bottom-0" aria-hidden>
          <Image src={img(PHOTO.sunsetBeach, 2400)} alt="" fill priority sizes="100vw" className="object-cover object-[60%_40%]" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-cream/95 via-cream/80 to-cream/45 lg:via-cream/45 lg:to-transparent" aria-hidden />
        <div className="container relative grid items-center gap-5 pb-16 pt-24 lg:h-[760px] lg:grid-cols-[1.05fr_1fr] lg:pb-32 lg:pt-20">
          <div>
            <motion.p {...fade(0)} className="text-[13px] font-semibold uppercase tracking-[0.16em] text-ink-soft">Trips, stays and rides across India</motion.p>
            <h1 className="mt-5 text-[2.5rem] leading-[1.06] sm:whitespace-nowrap sm:text-6xl lg:text-[3.25rem] xl:text-[4.5rem]">
              <span className="block overflow-hidden pb-1"><motion.span className="block" {...rise(0.05)}>Explore India,</motion.span></span>{" "}
              <span className="block overflow-hidden pb-2"><motion.span className="block" {...rise(0.15)}><em>one sunset</em> at a time.</motion.span></span>
            </h1>
            <motion.p {...fade(0.3)} className="mt-5 max-w-md text-lg text-ink-soft">Book a hand-picked trip, a room near where you&rsquo;re going and a scooter to get there, all with the full price up front.</motion.p>
            <motion.p {...fade(0.35)} className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-ink">
              <span className="inline-flex items-center gap-1.5"><BadgeCheck size={17} strokeWidth={1.6} /> Checked local partners</span>
              <span className="inline-flex items-center gap-1.5"><RotateCcw size={16} strokeWidth={1.6} /> Free cancellation before you travel</span>
            </motion.p>
          </div>
          <div className="relative h-32 w-full sm:h-64 lg:h-[520px] lg:max-w-none" aria-hidden>
            <Shot y={a} src={PHOTO.houseboat} className="inset-0 lg:left-[4%] lg:right-auto lg:top-4 lg:h-[340px] lg:w-[290px] xl:left-[13%]" delay={0.2} reduce={!!reduce} sizes="(max-width: 1024px) 90vw, 400px" />
            <Shot y={b} src={PHOTO.tajDoor} className="right-0 top-24 hidden h-[260px] w-[250px] lg:block" delay={0.3} reduce={!!reduce} sizes="400px" />
            <Shot y={c} src={PHOTO.gateway} className="bottom-0 left-[24%] hidden h-[210px] w-[290px] lg:block" delay={0.4} reduce={!!reduce} sizes="320px" />
          </div>
        </div>
      </section>
      <motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: 0.4, ease: EASE } })}
        className="container relative z-10 -mt-9 lg:-mt-[92px]">
        <SearchPill startPoints={startPoints} />
      </motion.div>
      <Benefits />
    </>
  );
}

function Shot({ y, src, className, delay, reduce, sizes }: { y: ReturnType<typeof useTransform<number, number>>; src: string; className: string; delay: number; reduce: boolean; sizes: string }) {
  return (
    <motion.div style={{ y }} className={`absolute ${className}`}>
      <motion.div initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, delay, ease: EASE }}
        className="relative h-full w-full overflow-hidden rounded-3xl border-4 border-white shadow-lift">
        <Image src={img(src, 800)} alt="" fill sizes={sizes} className="object-cover" />
      </motion.div>
    </motion.div>
  );
}

const BENEFITS = [
  { icon: IndianRupee, title: "The full price, first", text: "What's included is listed. No surprises at checkout." },
  { icon: BadgeCheck, title: "Partners we check", text: "Agencies, hotels and rental shops are reviewed." },
  { icon: RotateCcw, title: "Plans can change", text: "Cancel online yourself, before you travel." },
  { icon: MessageSquareQuote, title: "Reviews you can trust", text: "Only people who booked a trip can review it." },
];

function Benefits() {
  return (
    <section aria-label="Why Travvy" className="container pt-14 lg:pt-16">
      <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-line">
        {BENEFITS.map((b) => (
          <li key={b.title} className="flex gap-4 lg:px-7 lg:first:pl-0 lg:last:pr-0">
            <b.icon size={26} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
            <div><h2 className="!font-sans text-[15px] !font-semibold">{b.title}</h2><p className="mt-1 text-sm text-ink-muted">{b.text}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

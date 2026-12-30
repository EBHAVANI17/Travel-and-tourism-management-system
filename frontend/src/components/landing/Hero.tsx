"use client";
import Image from "next/image";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { BadgeCheck, IndianRupee, MessageSquareQuote, RotateCcw } from "lucide-react";
import { img } from "@/lib/format";
import { PHOTO } from "@/lib/photos";
import { SearchPill } from "./SearchPill";

const EASE = [0.2, 0.7, 0.2, 1] as const;

export function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const still = reduce ? 0 : 1;
  const bg = useTransform(scrollYProgress, [0, 1], [0, 90 * still]);
  const a = useTransform(scrollYProgress, [0, 1], [0, -40 * still]);
  const b = useTransform(scrollYProgress, [0, 1], [0, -95 * still]);
  const c = useTransform(scrollYProgress, [0, 1], [0, -60 * still]);
  const rise = (delay: number) => (reduce ? {} : { initial: { y: "110%" }, animate: { y: 0 }, transition: { duration: 0.55, delay, ease: EASE } });

  return (
    <>
      <section ref={ref} className="relative overflow-hidden">
        <motion.div style={{ y: bg }} className="absolute inset-x-0 -top-10 bottom-0" aria-hidden>
          <Image src={img(PHOTO.sunsetBeach, 2400)} alt="" fill priority sizes="100vw" className="object-cover object-[60%_40%]" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-cream/95 via-cream/80 to-cream/45 lg:via-cream/45 lg:to-transparent" aria-hidden />
        <div className="container relative grid items-center gap-5 pb-16 pt-24 lg:h-[760px] lg:grid-cols-[1.05fr_1fr] lg:pb-32 lg:pt-20">
          <div>
            <h1 className="text-[2.5rem] leading-[1.06] sm:whitespace-nowrap sm:text-6xl lg:text-[3.25rem] xl:text-[4.5rem]">
              <span className="block overflow-hidden pb-1"><motion.span className="block" {...rise(0.05)}>Explore the world,</motion.span></span>{" "}
              <span className="block overflow-hidden pb-2"><motion.span className="block" {...rise(0.15)}><em>one sunset</em> at a time.</motion.span></span>
            </h1>
          </div>
          <div className="relative h-60 w-full sm:h-64 lg:h-[520px] lg:max-w-none" aria-hidden>
            <Shot y={a} src={PHOTO.kyoto} className="inset-0 lg:left-[4%] lg:right-auto lg:top-4 lg:h-[340px] lg:w-[290px] xl:left-[13%]" delay={0.2} reduce={!!reduce} sizes="(max-width: 1024px) 90vw, 400px" />
            <Shot y={b} src={PHOTO.paris} className="right-0 top-24 hidden h-[260px] w-[250px] lg:block" delay={0.3} reduce={!!reduce} sizes="400px" />
            <Shot y={c} src={PHOTO.santorini} className="bottom-0 left-[24%] hidden h-[210px] w-[290px] lg:block" delay={0.4} reduce={!!reduce} sizes="320px" />
          </div>
        </div>
      </section>
      <motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: 0.4, ease: EASE } })}
        className="container relative z-10 -mt-9 lg:-mt-[92px]">
        <SearchPill />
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
  { icon: IndianRupee, title: "Full price upfront" },
  { icon: BadgeCheck, title: "Checked partners" },
  { icon: RotateCcw, title: "Cancel before you travel" },
  { icon: MessageSquareQuote, title: "Reviews from real trips" },
];

function Benefits() {
  return (
    <section aria-label="Why Travvy" className="container pt-10 lg:pt-12">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4">
        {BENEFITS.map((b) => (
          <li key={b.title} className="flex items-center gap-2.5 text-sm font-medium lg:justify-center lg:text-[15px]"><b.icon size={20} strokeWidth={1.6} className="shrink-0" aria-hidden /> {b.title}</li>
        ))}
      </ul>
    </section>
  );
}

"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { img } from "@/lib/format";

export interface Frame { name: string; note: string; photo: string; href: string; }

const PIN = "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";

/**
 * Large frames that slide from right to left. On a big screen the section holds still while you scroll down
 * and the scroll moves the frames; on phones, or with reduced motion, it is a row you swipe.
 */
export function CityFrames({ intro, frames }: { intro: React.ReactNode; frames: Frame[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0); // how far the row moves, in px; 0 = not pinned
  const distance = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(() => -scrollYProgress.get() * distance.get());

  useEffect(() => {
    const mq = window.matchMedia(PIN);
    const measure = () => {
      const far = mq.matches && track.current ? Math.max(0, track.current.scrollWidth - document.documentElement.clientWidth) : 0;
      distance.set(far); setTravel(far);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener("resize", measure);
    mq.addEventListener("change", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); mq.removeEventListener("change", measure); };
  }, [distance]);

  // tabbing to a frame that is off to the side scrolls the page until it is in view
  const reveal = (e: React.FocusEvent<HTMLElement>) => {
    if (!travel || !section.current || !e.target.matches(":focus-visible")) return;
    const frame = e.target.closest<HTMLElement>("[data-frame]");
    if (!frame) return;
    const top = section.current.getBoundingClientRect().top + window.scrollY;
    const want = frame.offsetLeft - (document.documentElement.clientWidth - frame.offsetWidth) / 2;
    window.scrollTo({ top: top + Math.min(travel, Math.max(0, want)), behavior: "instant" });
  };

  return (
    <section id="explore" ref={section} className="relative mt-16 bg-navy-wash lg:mt-[104px]" style={travel ? { height: `calc(100vh + ${travel}px)` } : undefined}>
      <div className={clsx(travel ? "sticky top-0 flex h-screen items-center overflow-clip" : "py-12")}>
        <motion.div ref={track} onFocus={reveal} style={{ x }} role="group" aria-label="Cities to explore"
          className={clsx("relative flex flex-col gap-8 lg:flex-row lg:items-stretch lg:gap-7 lg:pl-[max(2.5rem,calc((100vw-1240px)/2))]", travel ? "w-max pt-16" : "lg:overflow-x-auto lg:pr-10")}>
          <div data-frame className="relative z-20 flex shrink-0 flex-col justify-center px-6 sm:px-10 lg:w-[400px] lg:px-0 lg:pr-6">{intro}</div>
          <div className={clsx("flex gap-4 px-6 sm:px-10 lg:gap-7 lg:px-0", !travel && "snap-x snap-mandatory overflow-x-auto pb-2 [scrollbar-width:none] lg:snap-none lg:overflow-visible", travel && "pr-10")}>
            {frames.map((f, i) => (
              <Link key={f.name} data-frame href={f.href}
                className="group relative block h-[420px] w-[80vw] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-4xl lg:h-[min(68vh,640px)] lg:w-[44vw] lg:max-w-[720px]">
                <Image src={img(f.photo, 1400)} alt="" fill sizes="(min-width: 1024px) 44vw, 80vw" className="object-cover transition duration-700 ease-out group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-navy-dark/85 via-navy-dark/15 via-50% to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-paper lg:p-9">
                  <span>
                    <strong className="block font-display text-3xl font-normal leading-tight lg:text-5xl">{f.name}</strong>
                    <span className="mt-1 block text-sm lg:text-base">{f.note}</span>
                  </span>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-paper text-ink transition group-hover:bg-orange" aria-hidden><ArrowRight size={19} strokeWidth={1.7} /></span>
                </span>
                <span className="sr-only">, frame {i + 1} of {frames.length}</span>
              </Link>
            ))}
          </div>
        </motion.div>
        {travel > 0 && <span className="absolute inset-x-10 bottom-7 h-0.5 overflow-hidden rounded-full bg-navy/15" aria-hidden><motion.span className="block h-full origin-left bg-navy" style={{ scaleX: scrollYProgress }} /></span>}
      </div>
    </section>
  );
}

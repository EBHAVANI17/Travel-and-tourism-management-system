"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import clsx from "clsx";
import { img } from "@/lib/format";

export interface Oval { id: number; name: string; photo: string; distance: string; time: string; }

/** A row of tall ovals: swipe, drag with a mouse, press the arrows, or focus it and use the arrow keys. */
export function NearbyOvals({ items }: { items: Oval[] }) {
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, left: 0, down: false, moved: false });
  const [grabbing, setGrabbing] = useState(false);
  const by = (d: number) => row.current?.scrollBy({ left: d * 230, behavior: "smooth" });

  return (
    <div className="relative min-w-0">
      <div ref={row} tabIndex={0} role="group" aria-label="Places nearby, scrollable"
        onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "ArrowRight") { e.preventDefault(); by(1); } if (e.key === "ArrowLeft") { e.preventDefault(); by(-1); } }}
        onPointerDown={(e) => { if (e.pointerType !== "mouse" || e.button !== 0 || !row.current) return; drag.current = { x: e.clientX, left: row.current.scrollLeft, down: true, moved: false }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.down || !row.current) return;
          if (!d.moved && Math.abs(e.clientX - d.x) > 6) { d.moved = true; setGrabbing(true); row.current.setPointerCapture(e.pointerId); }
          if (d.moved) row.current.scrollLeft = d.left - (e.clientX - d.x);
        }}
        onPointerUp={() => { drag.current.down = false; setGrabbing(false); }}
        onPointerCancel={() => { drag.current.down = false; setGrabbing(false); }}
        onPointerLeave={() => { if (!drag.current.moved) drag.current.down = false; }}
        onClickCapture={(e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false; } }}
        onDragStart={(e) => e.preventDefault()}
        className={clsx("flex gap-5 overflow-x-auto px-6 py-3 [scrollbar-width:none] sm:px-10 lg:pl-4 [&::-webkit-scrollbar]:hidden", grabbing ? "cursor-grabbing select-none" : "cursor-grab")}>
        {items.map((o, i) => (
          <Link key={o.id} href={`/explore/${o.id}`} draggable={false}
            className={clsx("group relative block h-[320px] w-[200px] shrink-0 overflow-hidden rounded-full transition duration-300 ease-out hover:-translate-y-1.5 lg:h-[360px] lg:w-[215px]", i % 2 === 1 && "lg:mt-10")}>
            <Image src={img(o.photo, 700)} alt="" fill sizes="540px" draggable={false} className={clsx("object-cover transition duration-500 ease-out group-hover:scale-105", i > 3 && "object-left")} />
            <span className="absolute inset-0 bg-gradient-to-t from-navy-dark/90 via-navy-dark/45 via-40% to-transparent" />
            <span className="absolute inset-x-0 bottom-0 px-6 pb-11 text-center text-paper">
              <strong className="block text-[17px] font-semibold leading-tight">{o.name}</strong>
              <span className="mt-1.5 block text-[13px]">{o.distance}</span>
              <span className="block text-[13px]">{o.time}</span>
            </span>
          </Link>
        ))}
      </div>
      <span className="pointer-events-none absolute -left-2 top-1/2 hidden h-[76px] w-[76px] -translate-y-1/2 place-items-center rounded-full bg-orange text-sm font-bold text-ink shadow-lift lg:grid" aria-hidden>Drag</span>
      <div className="mt-4 flex justify-end gap-2 px-6 sm:px-10">
        <button type="button" onClick={() => by(-1)} aria-label="Previous places" className="grid h-11 w-11 place-items-center rounded-full bg-paper transition hover:bg-navy hover:text-paper"><ArrowLeft size={18} strokeWidth={1.6} /></button>
        <button type="button" onClick={() => by(1)} aria-label="Next places" className="grid h-11 w-11 place-items-center rounded-full bg-paper transition hover:bg-navy hover:text-paper"><ArrowRight size={18} strokeWidth={1.6} /></button>
      </div>
    </div>
  );
}

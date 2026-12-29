"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const POINTS = 22;

/** A curved orange stroke that follows the mouse and fades when it rests. Mouse only; off with reduced motion, and on signed-in pages, where people come to get something done. */
export function CursorArc() {
  const path = usePathname();
  const off = /^\/(admin|partner|rental-partner|hotel-partner|payouts|trips|account|(stays|rentals)\/bookings)/.test(path);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current, g = c?.getContext("2d");
    if (off || !c || !g || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let pts: { x: number; y: number }[] = [];
    let mouse = { x: 0, y: 0 }, frame = 0, last = 0;
    const size = () => {
      const r = Math.min(2, window.devicePixelRatio || 1);
      c.width = innerWidth * r; c.height = innerHeight * r; g.setTransform(r, 0, 0, r, 0, 0);
    };
    const draw = (now: number) => {
      const step = Math.min(3, (now - last) / 16.7 || 1); last = now; // same speed on 60 and 120 Hz screens
      pts.forEach((p, i) => {
        const to = i ? pts[i - 1] : mouse, k = 1 - Math.pow(i ? 0.52 : 0.4, step);
        p.x += (to.x - p.x) * k; p.y += (to.y - p.y) * k;
      });
      g.clearRect(0, 0, innerWidth, innerHeight);
      const end = pts[POINTS - 1], length = Math.hypot(end.x - mouse.x, end.y - mouse.y);
      for (let i = 1; i < POINTS - 1; i++) {
        const a = pts[i - 1], b = pts[i], d = pts[i + 1], left = 1 - i / POINTS;
        g.lineCap = i === 1 ? "round" : "butt"; // round caps overlap into dots
        g.beginPath();
        g.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
        g.quadraticCurveTo(b.x, b.y, (b.x + d.x) / 2, (b.y + d.y) / 2);
        g.lineWidth = 0.6 + 4.4 * left;
        g.strokeStyle = `rgba(252, 117, 21, ${0.85 * left * Math.min(1, length / 40)})`;
        g.stroke();
      }
      if (length > 0.5) frame = requestAnimationFrame(draw);
      else { g.clearRect(0, 0, innerWidth, innerHeight); frame = 0; } // resting: no work at all
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse = { x: e.clientX, y: e.clientY };
      if (!pts.length) pts = Array.from({ length: POINTS }, () => ({ ...mouse }));
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
    };
    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(frame); g.clearRect(0, 0, innerWidth, innerHeight); window.removeEventListener("resize", size); window.removeEventListener("pointermove", move); };
  }, [off]);

  return off ? null : <canvas ref={ref} aria-hidden data-cursor-arc className="pointer-events-none fixed inset-0 z-[70] h-full w-full" />;
}

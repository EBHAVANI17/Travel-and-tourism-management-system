"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FlaskConical, X } from "lucide-react";

const KEY = "travvy:test-notice";

/** Small dismissible notice on the public test copy, so nobody takes a sample booking for a real one. */
export function TestSiteNotice() {
  const [open, setOpen] = useState(false);
  useEffect(() => { try { setOpen(!sessionStorage.getItem(KEY)); } catch { setOpen(true); } }, []);
  if (!open) return null;
  const close = () => { setOpen(false); try { sessionStorage.setItem(KEY, "1"); } catch { /* private mode */ } };
  return (
    <aside aria-label="Test site" className="fixed inset-x-3 bottom-3 app:bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl items-center gap-3 rounded-3xl bg-navy py-2 pl-4 pr-2 text-sm text-paper shadow-lift sm:rounded-full">
      <FlaskConical size={18} strokeWidth={1.6} className="shrink-0 text-orange" aria-hidden />
      <p className="flex-1 leading-snug">Test site: sample trips, no real bookings or money. Please don&rsquo;t enter real details.{" "}
        <Link href="/login" onClick={close} className="font-semibold underline underline-offset-4">Try a sample account</Link></p>
      <button type="button" onClick={close} aria-label="Close notice" className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-paper/10"><X size={18} /></button>
    </aside>
  );
}

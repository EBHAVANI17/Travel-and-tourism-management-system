"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, ChevronRight, Hotel } from "lucide-react";
import { api } from "@/lib/api";
import { Price } from "../Currency";
import { km } from "@/lib/explore";
import type { NearbyStays } from "@/lib/types";

/** Up to three stays near a place, with their cheapest nightly rate. */
export function StaysNearby({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const [data, setData] = useState<NearbyStays | null>(null);
  useEffect(() => {
    let cancelled = false;
    api<NearbyStays>(`/stays/nearby?lat=${lat}&lng=${lng}&radiusKm=3`).then((r) => { if (!cancelled) setData(r); }).catch(() => { /* optional panel */ });
    return () => { cancelled = true; };
  }, [lat, lng]);
  const hotels = data?.hotels.slice(0, 3) ?? [];
  const more = `/stays?lat=${lat}&lng=${lng}&near=${encodeURIComponent(label)}`;
  return (
    <div className="rounded-3xl border border-line bg-white p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-wash text-navy"><Hotel size={18} /></span>
        <span className="min-w-0 flex-1"><strong className="block text-sm">Stay nearby</strong>
          <span className="text-xs text-ink-muted">{data && !hotels.length ? "No stays within 3 km yet." : `Hotels and homestays near ${label}`}</span></span>
      </div>
      {hotels.length > 0 && (
        <ul className="mt-3 grid gap-1.5">
          {hotels.map((h) => (
            <li key={h.id}>
              <Link href={`/stays/hotels/${h.id}`} className="flex items-center gap-2 rounded-2xl px-2 py-1.5 text-sm hover:bg-mist">
                <span className="min-w-0 flex-1 truncate font-semibold">{h.name}{h.verified && <BadgeCheck size={13} className="ml-1 inline text-navy" aria-label="Verified" />}</span>
                <span className="shrink-0 text-xs text-ink-muted">{h.distanceKm != null ? km(h.distanceKm) : ""} · from <Price amount={h.fromPerNight ?? 0} /></span>
                <ChevronRight size={14} className="shrink-0 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href={more} className="mt-2 inline-flex items-center gap-1 px-2 text-xs font-semibold text-navy hover:underline">See stays near here <ChevronRight size={13} /></Link>
    </div>
  );
}

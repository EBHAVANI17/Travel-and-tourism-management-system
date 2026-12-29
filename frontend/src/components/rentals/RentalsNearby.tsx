"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, Bike, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { Price } from "../Currency";
import { km } from "@/lib/explore";
import type { NearbyShops } from "@/lib/types";

/** Up to three rental shops near a point, with their cheapest day rate. */
export function RentalsNearby({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const [data, setData] = useState<NearbyShops | null>(null);
  useEffect(() => {
    let cancelled = false;
    api<NearbyShops>(`/rentals/nearby?lat=${lat}&lng=${lng}&radiusKm=5`).then((r) => { if (!cancelled) setData(r); }).catch(() => { /* optional panel */ });
    return () => { cancelled = true; };
  }, [lat, lng]);
  const shops = data?.shops.slice(0, 3) ?? [];
  return (
    <div className="rounded-3xl border border-line bg-white p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-wash text-navy"><Bike size={18} /></span>
        <span className="min-w-0 flex-1"><strong className="block text-sm">Rent a scooter or car</strong>
          <span className="text-xs text-ink-muted">{data && !shops.length ? "No rental shops within 5 km yet." : `Shops near ${label}`}</span></span>
      </div>
      {shops.length > 0 && (
        <ul className="mt-3 grid gap-1.5">
          {shops.map((s) => (
            <li key={s.id}>
              <Link href={`/rentals/shops/${s.id}`} className="flex items-center gap-2 rounded-2xl px-2 py-1.5 text-sm hover:bg-mist">
                <span className="min-w-0 flex-1 truncate font-semibold">{s.name}{s.verified && <BadgeCheck size={13} className="ml-1 inline text-navy" aria-label="Verified" />}</span>
                <span className="shrink-0 text-xs text-ink-muted">{s.distanceKm != null ? km(s.distanceKm) : ""} · from <Price amount={s.fromPerDay ?? 0} />/day</span>
                <ChevronRight size={14} className="shrink-0 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/rentals" className="mt-2 inline-flex items-center gap-1 px-2 text-xs font-semibold text-navy hover:underline">See all rentals <ChevronRight size={13} /></Link>
    </div>
  );
}

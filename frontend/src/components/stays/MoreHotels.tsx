"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Globe2, Hotel, Navigation, Phone } from "lucide-react";
import { api } from "@/lib/api";
import type { NearbyResult } from "@/lib/types";
import { km } from "@/lib/explore";
import { goUrl } from "@/lib/navigate";

const PAGE = 6;

/** Hotels that exist around here but don't sell rooms on Travvy: contact details and the way there, never a made-up price. */
export function MoreHotels({ lat, lng, label, narrow }: { lat: number; lng: number; label: string; narrow?: boolean }) {
  const [data, setData] = useState<NearbyResult | null>(null);
  const [n, setN] = useState(PAGE);
  useEffect(() => {
    let cancelled = false;
    setData(null); setN(PAGE);
    api<NearbyResult>(`/explore/nearby?lat=${lat}&lng=${lng}&radiusKm=4&category=STAY&limit=60`)
      .then((r) => { if (!cancelled) setData(r); }).catch(() => { /* optional panel */ });
    return () => { cancelled = true; };
  }, [lat, lng]);
  if (!data?.results.length) return null;
  return (
    <section className={narrow ? "mt-6" : "mt-10"} aria-labelledby="more-hotels">
      <h2 id="more-hotels" className="text-2xl font-semibold">More hotels around {label}</h2>
      <p className="mt-1 text-sm text-ink-muted">These aren&rsquo;t on Travvy yet, so contact them directly for prices and rooms. Details © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a>.</p>
      <ul className={`mt-4 grid gap-3 sm:grid-cols-2 ${narrow ? "" : "lg:grid-cols-3"}`}>
        {data.results.slice(0, n).map(({ place: p, distanceKm }) => (
          <li key={p.id} className="card flex flex-col p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-wash text-navy"><Hotel size={18} /></span>
              <div className="min-w-0 flex-1"><h3 className="font-semibold leading-snug"><Link href={`/explore/${p.id}`} className="hover:text-navy">{p.name}</Link></h3>
                <p className="text-xs text-ink-muted">{p.summary} · {km(distanceKm)}{p.address ? ` · ${p.address}` : ""}</p></div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-3 text-xs font-semibold">
              <Link href={goUrl(p, p.name)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 hover:border-navy"><Navigation size={13} /> Directions</Link>
              {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 hover:border-navy"><Globe2 size={13} /> Website <ArrowUpRight size={11} /></a>}
              {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 hover:border-navy"><Phone size={13} /> Call</a>}
            </div>
          </li>
        ))}
      </ul>
      {data.results.length > n && <button type="button" onClick={() => setN(n + 12)} className="btn-ghost mt-4">Show more hotels</button>}
    </section>
  );
}

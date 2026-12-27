import Link from "next/link";
import { ArrowRight, MapPin, Navigation } from "lucide-react";
import { serverGet } from "@/lib/server-api";
import type { ExploreMeta, NearbyResult } from "@/lib/types";
import { CATEGORY, MODE, fare, km, mins } from "@/lib/explore";
import { Reveal } from "../Motion";

const START = "Sandal Soap Factory Metro Station";
const SHOW = ["Orion Mall", "ISKCON Temple Bangalore", "Sri Mahalakshmi Temple", "Lulu Mall Bengaluru", "Yeshwanthpur Junction (railway)"];

/** Live example on the home page: what Explore nearby shows from one Bengaluru landmark. */
export async function ExploreTeaser() {
  const meta = await serverGet<ExploreMeta>("/explore/meta", 300);
  const start = meta?.startPoints.find((s) => s.name === START);
  if (!start) return null;
  const near = await serverGet<NearbyResult>(`/explore/nearby?lat=${start.lat}&lng=${start.lng}&radiusKm=6&people=2&limit=100`, 300);
  const rows = SHOW.map((n) => near?.results.find((r) => r.place.name === n)).filter(Boolean) as NearbyResult["results"];
  if (rows.length === 0) return null;

  return (
    <section id="explore" className="container py-24">
      <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="eyebrow">Explore nearby</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">Know what&rsquo;s around you, and <span className="text-moss">how to get there</span></h2>
          <p className="mt-5 max-w-md text-ink-soft">
            Share your location or pick a landmark. Travvy lists temples, malls, food, parks and transport nearby with the distance,
            travel time, estimated fare for walking, metro, auto or cab, and one-tap directions.
          </p>
          <Link href="/explore" className="btn-primary mt-8"><Navigation size={16} /> Explore near me</Link>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="card p-5 shadow-lift sm:p-6">
            <p className="flex items-center gap-2 text-sm text-ink-muted"><MapPin size={15} className="text-moss" /> Example from <strong className="text-ink">Sandal Soap Factory, Bengaluru</strong></p>
            <ul className="mt-4 grid gap-2.5">
              {rows.map((r) => {
                const C = CATEGORY[r.place.category];
                const M = r.best ? MODE[r.best.mode] : null;
                return (
                  <li key={r.place.id}>
                    <Link href={`/explore/${r.place.id}`} className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:border-moss/40 hover:shadow-soft">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-paper" style={{ background: C.color }}><C.icon size={19} /></span>
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-sm">{r.place.name}</strong>
                        <span className="text-xs text-ink-muted">{C.label} · {km(r.roadKm)}</span>
                      </span>
                      {r.best && M && (
                        <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-lime-wash px-3 py-1.5 text-xs font-semibold sm:inline-flex">
                          <M.icon size={14} className="text-moss" />{r.best.label} · {mins(r.best.minutes)} · {fare(r.best)}
                        </span>
                      )}
                      <ArrowRight size={16} className="shrink-0 text-ink-muted transition group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[11px] text-ink-muted">Live estimates for 2 people. Fares depend on traffic and time of day.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

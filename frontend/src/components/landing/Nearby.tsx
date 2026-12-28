import { serverGet } from "@/lib/server-api";
import type { NearbyResult, StartPoint } from "@/lib/types";
import { MODE, km, mins } from "@/lib/explore";
import { PLACE_PHOTO } from "@/lib/photos";
import { Reveal } from "../Motion";
import { NearbyOvals, type Oval } from "./NearbyOvals";
import { UseMyLocation } from "./UseMyLocation";

const START = "Sandal Soap Factory Metro Station";
const SHOW = ["Orion Mall", "ISKCON Temple Bangalore", "CTR (Shri Sagar)", "Sankey Tank", "Lulu Mall Bengaluru", "Malleshwaram 8th Cross Market", "Sri Mahalakshmi Temple"];

/** A live example of Explore nearby, from one Bengaluru landmark. */
export async function Nearby({ startPoints }: { startPoints: StartPoint[] }) {
  const start = startPoints.find((s) => s.name === START);
  if (!start) return null;
  const near = await serverGet<NearbyResult>(`/explore/nearby?lat=${start.lat}&lng=${start.lng}&radiusKm=6&people=2&limit=100`, 300);
  const ovals: Oval[] = SHOW.flatMap((n) => {
    const r = near?.results.find((x) => x.place.name === n);
    const photo = r && PLACE_PHOTO[r.place.category];
    return r && photo ? [{ id: r.place.id, name: r.place.name, photo, distance: km(r.roadKm), time: r.best ? `${mins(r.best.minutes)} · ${MODE[r.best.mode].verb.replace(/^(Take the |Take an |Book a |Rent a )/, "").toLowerCase()}` : "" }] : [];
  });
  if (ovals.length === 0) return null;
  return (
    <section id="explore" className="px-3 pt-16 sm:px-5 lg:pt-[104px]">
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 overflow-hidden rounded-4xl bg-navy-wash py-12 lg:grid-cols-[1fr_2fr] lg:py-16">
        <Reveal className="px-6 sm:px-10 lg:pl-20 lg:pr-0">
          <h2 className="text-3xl leading-[1.12] lg:text-[2.75rem]">What&rsquo;s <em>around you</em>, right now</h2>
          <p className="mt-4 text-ink-soft">Temples, food, malls and parks near you, with the distance, the best way to get there and what the ride should cost.</p>
          <div className="mt-7"><UseMyLocation /></div>
          <p className="mt-6 text-[13px] text-ink-muted">This example starts at Sandal Soap Factory, Bengaluru. Photos show the kind of place, not the exact spot.</p>
        </Reveal>
        <NearbyOvals items={ovals} />
      </div>
    </section>
  );
}

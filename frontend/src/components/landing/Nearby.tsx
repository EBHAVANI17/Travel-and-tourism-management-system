import { CITIES } from "@/lib/photos";
import { exploreUrl } from "@/lib/explore";
import { Reveal } from "../Motion";
import { NearbyOvals } from "./NearbyOvals";
import { UseMyLocation } from "./UseMyLocation";

/** Explore nearby, anywhere: start from your own position or from a city on another continent. */
export function Nearby() {
  return (
    <section id="explore" className="px-3 pt-16 sm:px-5 lg:pt-[104px]">
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 rounded-4xl bg-navy-wash py-12 lg:grid-cols-[1fr_2fr] lg:py-16">
        <Reveal className="relative z-20 px-6 sm:px-10 lg:pl-20 lg:pr-0">
          <h2 className="text-3xl leading-[1.12] lg:text-[2.75rem]">What&rsquo;s <em>around you</em>, anywhere in the world</h2>
          <p className="mt-4 text-ink-soft">Sights, food, markets and parks near you or in the city you&rsquo;re dreaming of, with the distance and the best way to get there.</p>
          <div className="mt-7"><UseMyLocation /></div>
        </Reveal>
        <NearbyOvals items={CITIES.map((c) => ({ id: c.name, name: c.name, photo: c.photo, note: c.country, href: exploreUrl(c) }))} />
      </div>
    </section>
  );
}

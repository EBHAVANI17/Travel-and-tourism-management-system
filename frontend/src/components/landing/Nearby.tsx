import { CITIES } from "@/lib/photos";
import { exploreUrl } from "@/lib/explore";
import { CityFrames } from "./CityFrames";
import { UseMyLocation } from "./UseMyLocation";

/** Explore nearby, anywhere: start from your own position or from a city on another continent. */
export function Nearby() {
  return (
    <CityFrames frames={CITIES.slice(0, 8).map((c) => ({ name: c.name, photo: c.photo, note: c.country, href: exploreUrl(c) }))}
      intro={<>
        <h2 className="text-3xl leading-[1.12] lg:text-[2.75rem]">What&rsquo;s <em>around you</em>, anywhere in the world</h2>
        <p className="mt-4 text-ink-soft">Sights, food, markets and parks near you or in the city you&rsquo;re dreaming of, with the distance and the best way to get there.</p>
        <div className="mt-7"><UseMyLocation /></div>
      </>} />
  );
}

import type { Metadata } from "next";
import { serverGet } from "@/lib/server-api";
import type { ExploreMeta } from "@/lib/types";
import { PHOTO } from "@/lib/photos";
import { PageHeader } from "@/components/PageHeader";
import { ExploreClient } from "@/components/explore/ExploreClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Explore nearby",
  description: "Sights, food, markets, parks and transport around you or any city in the world, with distance, travel time, local fares and directions.",
};

export default async function ExplorePage() {
  const meta = (await serverGet<ExploreMeta>("/explore/meta", 300)) ?? { cities: [], categories: [], startPoints: [] };
  return (
    <>
      <PageHeader image={PHOTO.rome} eyebrow="Explore nearby" title={<>What&rsquo;s <em>around</em> you?</>}
        text="Places to see, eat and shop near you or in any city in the world, how far each one is, and the best way to get there." />
      <ExploreClient meta={meta} />
    </>
  );
}

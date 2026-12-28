import { serverGet } from "@/lib/server-api";
import type { ExploreMeta, Home } from "@/lib/types";
import { Hero } from "@/components/landing/Hero";
import { Featured } from "@/components/landing/Featured";
import { Nearby } from "@/components/landing/Nearby";
import { StaysSection } from "@/components/landing/StaysSection";
import { RentalsSection } from "@/components/landing/RentalsSection";
import { ReviewRows } from "@/components/landing/ReviewRows";
import { Faq, Partners } from "@/components/landing/Sections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [home, meta] = await Promise.all([serverGet<Home>("/meta/home"), serverGet<ExploreMeta>("/explore/meta", 300)]);
  const data = home!;
  const points = meta?.startPoints ?? [];
  // stays and rentals are shown around the middle of the main city
  const centre = points.find((p) => p.name.startsWith("Majestic")) ?? points[0];
  return (
    <>
      <Hero startPoints={points} />
      <Featured trips={data.featured} categories={data.categories} />
      <Nearby startPoints={points} />
      <StaysSection from={centre} />
      <RentalsSection from={centre} />
      <ReviewRows items={data.testimonials} trips={data.featured} />
      <Partners />
      <Faq />
    </>
  );
}

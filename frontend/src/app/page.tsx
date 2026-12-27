import { serverGet } from "@/lib/server-api";
import type { Home } from "@/lib/types";
import { Hero } from "@/components/landing/Hero";
import { Mission } from "@/components/landing/Mission";
import { Destinations } from "@/components/landing/Destinations";
import { ExploreTeaser } from "@/components/landing/ExploreTeaser";
import { TripsCarousel } from "@/components/landing/TripsCarousel";
import { Faq, HowItWorks, Partners, Promise, Testimonials } from "@/components/landing/Sections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = (await serverGet<Home>("/meta/home"))!;
  return (
    <>
      <Hero data={data} />
      <Mission />
      <Destinations />
      <TripsCarousel trips={data.featured} />
      <ExploreTeaser />
      <HowItWorks />
      <Promise />
      <Testimonials items={data.testimonials} />
      <Partners />
      <Faq />
    </>
  );
}

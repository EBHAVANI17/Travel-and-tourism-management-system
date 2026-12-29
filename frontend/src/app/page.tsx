import { serverGet } from "@/lib/server-api";
import type { Home } from "@/lib/types";
import { Hero } from "@/components/landing/Hero";
import { Featured } from "@/components/landing/Featured";
import { Nearby } from "@/components/landing/Nearby";
import { StaysSection } from "@/components/landing/StaysSection";
import { RentalsSection } from "@/components/landing/RentalsSection";
import { ReviewRows } from "@/components/landing/ReviewRows";
import { Faq, Partners } from "@/components/landing/Sections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = (await serverGet<Home>("/meta/home"))!;
  return (
    <>
      <Hero />
      <Featured trips={data.featured} categories={data.categories} />
      <Nearby />
      <StaysSection />
      <RentalsSection />
      <ReviewRows items={data.testimonials} trips={data.featured} />
      <Partners />
      <Faq />
    </>
  );
}

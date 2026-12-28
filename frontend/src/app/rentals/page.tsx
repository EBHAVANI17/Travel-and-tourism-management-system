import type { Metadata } from "next";
import { Suspense } from "react";
import { serverGet } from "@/lib/server-api";
import type { ExploreMeta } from "@/lib/types";
import { PHOTO } from "@/lib/photos";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { RentalsClient } from "@/components/rentals/RentalsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Rent a scooter, bike or car",
  description: "Scooters, motorbikes and cars from local rental shops near you, priced for your exact times, with what's free to book.",
};

export default async function RentalsPage() {
  const meta = (await serverGet<ExploreMeta>("/explore/meta", 300)) ?? { cities: [], categories: [], startPoints: [] };
  return (
    <>
      <PageHeader image={PHOTO.roadTrip} eyebrow="Get around" title={<>Rent a ride <em>near you</em></>}
        text="Scooters, bikes and cars from local shops, priced for your exact times. Book online, pay at pick-up or online." />
      <Suspense fallback={<Loading />}><RentalsClient meta={meta} /></Suspense>
    </>
  );
}

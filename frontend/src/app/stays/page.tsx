import type { Metadata } from "next";
import { Suspense } from "react";
import { serverGet } from "@/lib/server-api";
import type { ExploreMeta } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { StaysClient } from "@/components/stays/StaysClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Hotels and homestays nearby",
  description: "Hotels, homestays and hostels near you or near the places you're visiting, with the total for your dates and rooms still free.",
};

export default async function StaysPage() {
  const meta = (await serverGet<ExploreMeta>("/explore/meta", 300)) ?? { cities: [], categories: [], startPoints: [] };
  return (
    <>
      <PageHeader eyebrow="Stay nearby" title={<>Sleep close to <span className="text-moss">where you&rsquo;re going</span></>}
        text="Hotels, homestays and hostels with the full price for your dates. Book online, pay at check-in or online." />
      <Suspense fallback={<Loading />}><StaysClient meta={meta} /></Suspense>
    </>
  );
}

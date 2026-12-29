import type { Metadata } from "next";
import { Suspense } from "react";
import { PHOTO } from "@/lib/photos";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { StaysClient } from "@/components/stays/StaysClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Hotels and homestays nearby",
  description: "Hotels, homestays and hostels near you or near the places you're visiting, with the total for your dates and rooms still free.",
};

export default function StaysPage() {
  return (
    <>
      <PageHeader image={PHOTO.pool} eyebrow="Stay nearby" title={<>Sleep close to <em>where you&rsquo;re going</em></>}
        text="Hotels, homestays and hostels with the full price for your dates. Book online, pay at check-in or online." />
      <Suspense fallback={<Loading />}><StaysClient /></Suspense>
    </>
  );
}

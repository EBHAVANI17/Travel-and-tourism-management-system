import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { serverGet } from "@/lib/server-api";
import type { HotelCard } from "@/lib/types";
import { Loading } from "@/components/Loading";
import { HotelView } from "@/components/stays/HotelView";

export const dynamic = "force-dynamic";

async function load(id: string) {
  return /^\d+$/.test(id) ? serverGet<HotelCard>(`/stays/hotels/${id}`, 30) : null;
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const h = await load(params.id);
  return h ? { title: `${h.name} · Stays`, description: h.description ?? `${h.kindLabel} at ${h.address}.` } : { title: "Stay not found" };
}

export default async function HotelPage({ params }: { params: { id: string } }) {
  const hotel = await load(params.id);
  if (!hotel) notFound();
  return <Suspense fallback={<Loading />}><HotelView initial={hotel} /></Suspense>;
}

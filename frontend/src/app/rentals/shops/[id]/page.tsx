import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { serverGet } from "@/lib/server-api";
import type { ShopCard } from "@/lib/types";
import { Loading } from "@/components/Loading";
import { ShopView } from "@/components/rentals/ShopView";

export const dynamic = "force-dynamic";

async function load(id: string) {
  return /^\d+$/.test(id) ? serverGet<ShopCard>(`/rentals/shops/${id}`, 30) : null;
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const s = await load(params.id);
  return s ? { title: `${s.name} · Rentals`, description: `Scooters, bikes and cars to rent at ${s.name}, ${s.address}.` } : { title: "Shop not found" };
}

export default async function ShopPage({ params }: { params: { id: string } }) {
  const shop = await load(params.id);
  if (!shop) notFound();
  return <Suspense fallback={<Loading />}><ShopView initial={shop} /></Suspense>;
}

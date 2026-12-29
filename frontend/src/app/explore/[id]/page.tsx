import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serverGet } from "@/lib/server-api";
import type { PlaceDetail } from "@/lib/types";
import { PlaceView } from "@/components/explore/PlaceView";

export const dynamic = "force-dynamic";

const getPlace = (id: string) => (/^\d+$/.test(id) ? serverGet<PlaceDetail>(`/explore/places/${id}`, 300) : Promise.resolve(null));

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const d = await getPlace(params.id);
  return d ? { title: `${d.place.name}: how to get there`, description: d.place.summary } : { title: "Place not found" };
}

export default async function PlacePage({ params }: { params: { id: string } }) {
  const d = await getPlace(params.id);
  if (!d) notFound();
  return <PlaceView key={d.place.id} initial={d} />;
}

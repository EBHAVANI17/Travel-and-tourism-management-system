import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { GoMode } from "@/lib/navigate";
import { DirectionsClient } from "@/components/directions/DirectionsClient";

export const metadata: Metadata = { title: "Directions", description: "The way there on a 3D map, turn by turn.", robots: { index: false } };

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function DirectionsPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const m = one(searchParams.to).match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m || Math.abs(+m[1]) > 85 || Math.abs(+m[2]) > 180) notFound();
  const by = one(searchParams.by).toUpperCase();
  return <DirectionsClient key={m[0]} to={{ lat: +m[1], lng: +m[2] }} name={one(searchParams.name).trim().slice(0, 100) || "Your destination"}
    by={(["CAR", "BIKE", "WALK"].includes(by) ? by : "CAR") as GoMode} />;
}

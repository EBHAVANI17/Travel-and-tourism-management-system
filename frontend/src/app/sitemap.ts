import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const API_URL = process.env.API_URL || "http://localhost:8081";

export const revalidate = 3600;

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/api${path}`, { next: { revalidate } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

/** Public pages plus every package, place, stay and rental shop, so search engines can find them. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" | "yearly" = "weekly") =>
    ({ url: `${SITE.url}${path}`, lastModified: now, changeFrequency, priority });
  const out: MetadataRoute.Sitemap = [
    page("/", 1, "daily"), page("/packages", 0.9, "daily"), page("/agencies", 0.9, "daily"), page("/explore", 0.8), page("/stays", 0.8), page("/rentals", 0.8),
    page("/guide", 0.6, "monthly"), page("/contact", 0.4, "yearly"), page("/refunds", 0.3, "yearly"), page("/privacy", 0.2, "yearly"), page("/terms", 0.2, "yearly"),
  ];
  const packages = await get<{ id: number }[]>("/packages");
  packages?.forEach((p) => out.push(page(`/packages/${p.id}`, 0.8)));
  (await get<{ id: number }[]>("/agencies"))?.forEach((a) => out.push(page(`/agencies/${a.id}`, 0.7)));
  const [meta, stays, shops] = await Promise.all([
    get<{ startPoints: { id: number }[] }>("/explore/meta"),
    get<{ id: number }[]>("/stays/featured?limit=200"),
    get<{ shops: { id: number }[] }>("/rentals/nearby?lat=12.9716&lng=77.5946&radiusKm=25"), // the only city with shops so far
  ]);
  meta?.startPoints.forEach((p) => out.push(page(`/explore/${p.id}`, 0.6, "monthly")));
  stays?.forEach((h) => out.push(page(`/stays/hotels/${h.id}`, 0.7)));
  shops?.shops.forEach((x) => out.push(page(`/rentals/shops/${x.id}`, 0.6)));
  return out;
}

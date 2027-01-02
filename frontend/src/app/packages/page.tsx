import type { Metadata } from "next";
import { serverGet } from "@/lib/server-api";
import type { PackageCard as P } from "@/lib/types";
import { PHOTO } from "@/lib/photos";
import { PageHeader } from "@/components/PageHeader";
import { PackageCard } from "@/components/PackageCard";
import { Reveal } from "@/components/Motion";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore tour packages" };

type SP = { q?: string; from?: string; category?: string; maxPrice?: string; maxDays?: string; date?: string; people?: string; sort?: string };

export default async function PackagesPage({ searchParams }: { searchParams: SP }) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) if (v) params.set(k, String(v));
  // hand-edited links: ignore a date or group size the API would reject
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.get("date") ?? "") || isNaN(Date.parse(params.get("date")!))) params.delete("date");
  if (!/^\d{1,3}$/.test(params.get("people") ?? "")) params.delete("people");
  const trip = new URLSearchParams();
  for (const k of ["date", "people"]) if (params.has(k)) trip.set(k, params.get(k)!);
  const query = trip.size ? `?${trip}` : "";
  const [packages, cats] = await Promise.all([
    serverGet<P[]>(`/packages?${params}`, 30),
    serverGet<{ active: string[] }>("/meta/categories", 300),
  ]);
  const list = packages ?? [];

  return (
    <>
      <PageHeader image={PHOTO.santorini} eyebrow="Explore" title={<>Find your next <em>trip</em></>}
        text="Every price is per person and all-in for what's listed. Filter by what matters to you." />
      <section className="container relative mt-8 md:-mt-12">
        <form method="get" role="search" className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <label className="field">From<input className="input" name="from" defaultValue={searchParams.from} placeholder="Any city or country" maxLength={80} /></label>
          <label className="field">To<input className="input" type="search" name="q" defaultValue={searchParams.q} placeholder="Destination or keyword" /></label>
          <label className="field">Style
            <select className="input" name="category" defaultValue={searchParams.category ?? ""}>
              <option value="">Any style</option>
              {(cats?.active ?? []).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">Travel date<input className="input" type="date" name="date" defaultValue={params.get("date") ?? ""} /></label>
          <label className="field">Travellers<input className="input" type="number" name="people" min={1} max={100} defaultValue={params.get("people") ?? ""} placeholder="Any" /></label>
          <label className="field">Max budget (₹)<input className="input" type="number" name="maxPrice" min={0} step={500} defaultValue={searchParams.maxPrice} /></label>
          <label className="field">Max days<input className="input" type="number" name="maxDays" min={1} max={60} defaultValue={searchParams.maxDays} /></label>
          <label className="field">Sort
            <select className="input" name="sort" defaultValue={searchParams.sort ?? ""}>
              <option value="">Recommended</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="duration">Shortest first</option>
            </select>
          </label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4 lg:justify-self-end"><button className="btn-primary flex-1 lg:px-10">Apply</button><Link href="/packages" className="btn-ghost">Reset</Link></div>
        </form>

        <p className="mt-8 text-sm text-ink-muted">{list.length} trip{list.length === 1 ? "" : "s"} found</p>
        {list.length === 0 ? (
          <div className="card mt-4 p-12 text-center">
            <h2 className="text-xl font-semibold">No trips match those filters</h2>
            <p className="mt-2 text-ink-muted">Try a higher budget or a different style, or ask an agency to plan it.</p>
            <Link href="/agencies" className="btn-primary mt-6">Find an agency</Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 0.08}><PackageCard p={p} priority={i < 3} query={query} /></Reveal>)}
          </div>
        )}
      </section>
    </>
  );
}

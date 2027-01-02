import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { serverGet } from "@/lib/server-api";
import type { AgencyCard as A } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { AgencyCard } from "@/components/agency/AgencyCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Travel agencies", description: "Find a travel agency by where you start and where you want to go, and write to it directly." };

export default async function AgenciesPage({ searchParams }: { searchParams: { from?: string; to?: string; name?: string } }) {
  const params = new URLSearchParams();
  for (const k of ["from", "to", "name"] as const) { const v = String(searchParams[k] ?? "").trim().slice(0, 80); if (v) params.set(k, v); }
  const list = (await serverGet<A[]>(`/agencies?${params}`, 30)) ?? [];
  return (
    <>
      <PageHeader eyebrow="Worldwide" title={<>Find a travel <em>agency</em></>} />
      <section className="container mt-6">
        <form method="get" role="search" className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <label className="field">From<input className="input" name="from" defaultValue={params.get("from") ?? ""} placeholder="City or country" maxLength={80} /></label>
          <label className="field">To<input className="input" name="to" defaultValue={params.get("to") ?? ""} placeholder="Where you want to go" maxLength={80} /></label>
          <label className="field">Agency name<input className="input" name="name" defaultValue={params.get("name") ?? ""} placeholder="Any" maxLength={80} /></label>
          <div className="flex items-end gap-2"><button className="btn-primary flex-1">Search</button>{params.size > 0 && <Link href="/agencies" className="btn-ghost">Clear</Link>}</div>
        </form>
        <p className="mt-8 text-sm text-ink-muted">{list.length === 60 ? "The first 60 agencies" : `${list.length} ${list.length === 1 ? "agency" : "agencies"}`}</p>
        {list.length === 0 ? (
          <div className="card mt-4 p-10 text-center"><h2 className="text-xl">No agency covers that route yet</h2>
            <p className="mt-2 text-ink-muted">Try a country instead of a city, or only one of the two.</p></div>
        ) : <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <AgencyCard key={a.id} a={a} />)}</div>}
        <p className="mt-10 text-center text-sm"><Link href="/register?type=agency" className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-4 hover:underline">Run an agency? List it here <ArrowRight size={15} aria-hidden /></Link></p>
      </section>
    </>
  );
}

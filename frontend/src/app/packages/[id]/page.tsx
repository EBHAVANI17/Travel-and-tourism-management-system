import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, Lightbulb, MapPin, Star, Sun, Users, X } from "lucide-react";
import { serverGet } from "@/lib/server-api";
import type { PackageDetail } from "@/lib/types";
import { date, img, nights, rating } from "@/lib/format";
import { Reveal } from "@/components/Motion";
import { BookingCard } from "@/components/package/BookingCard";
import { GettingThere } from "@/components/travel/GettingThere";
import { AskAgency } from "@/components/agency/AskAgency";
import { Reviews } from "@/components/package/Reviews";

export const dynamic = "force-dynamic";

const getPkg = (id: string) => (/^\d+$/.test(id) ? serverGet<PackageDetail>(`/packages/${id}`, 30) : Promise.resolve(null));

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const p = await getPkg(params.id);
  return p ? { title: p.name, description: p.summary } : { title: "Trip not found" };
}

export default async function PackagePage({ params, searchParams }: { params: { id: string }; searchParams: { date?: string; people?: string } }) {
  const p = await getPkg(params.id);
  if (!p) notFound();
  const facts = [
    { icon: MapPin, label: p.startFrom ? `${p.startFrom} to ${p.location}` : p.location },
    { icon: Clock, label: `${p.durationDays} days / ${nights(p.durationDays)} nights` },
    { icon: Star, label: `${rating(p.ratingAvg, p.ratingCount)} (${p.ratingCount} review${p.ratingCount === 1 ? "" : "s"})` },
    { icon: Users, label: `Up to ${p.maxGroup} people` },
    ...(p.bestSeason ? [{ icon: Sun, label: `Best: ${p.bestSeason}` }] : []),
  ];

  return (
    <>
      <section className="px-3 pt-[88px] sm:px-5">
        <div className="relative flex min-h-[68vh] items-end overflow-hidden rounded-4xl">
          <Image src={img(p.imageUrl, 2000)} alt="" fill priority sizes="100vw" className="animate-zoom object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/10" />
          <Reveal className="relative w-full px-6 pb-12 pt-32 text-paper sm:px-10 lg:px-14">
            <Link href="/packages" className="inline-flex items-center gap-1.5 text-sm text-paper/80 hover:text-paper"><ArrowLeft size={15} /> All packages</Link>
            <p className="mt-5"><span className="rounded-full bg-peach px-3 py-1 text-xs font-bold text-ink">{p.category}</span></p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold sm:text-6xl">{p.name}</h1>
            <p className="mt-3 max-w-2xl text-lg text-paper/85">{p.summary}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {facts.map((f) => <li key={f.label} className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-paper/10 px-3.5 py-1.5 text-sm backdrop-blur"><f.icon size={14} />{f.label}</li>)}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="container mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {!p.active && <p className="mb-6 rounded-2xl bg-sun/15 px-4 py-3 text-sm">This package is hidden from travellers.</p>}
          <nav className="sticky top-[68px] z-10 -mx-1 mb-4 flex gap-1 overflow-x-auto border-b border-line bg-mist/90 py-3 backdrop-blur" aria-label="Trip sections">
            {[["overview", "Overview"], ["itinerary", "Itinerary"], ["included", "What's included"], ["getting-there", "Getting there"], ["tips", "Tips"], ["reviews", "Reviews"]].map(([id, l]) => (
              <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-4 py-2 text-sm text-ink-soft hover:bg-paper hover:text-ink">{l}</a>
            ))}
          </nav>

          <Reveal><article id="overview" className="py-6">
            <h2 className="text-2xl font-semibold">Overview</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">{p.description}</p>
            <p className="mt-4 text-sm text-ink-muted">Operated by {p.agencyId ? <Link href={`/agencies/${p.agencyId}`} className="font-semibold text-ink underline underline-offset-4">{p.agencyName}</Link> : <strong className="text-ink">{p.agencyName}</strong>} · Runs {date(p.availableFrom)} to {date(p.availableTo)}</p>
          </article></Reveal>

          {p.itinerary.length > 0 && <Reveal><article id="itinerary" className="border-t border-line py-8">
            <h2 className="text-2xl font-semibold">Day-by-day itinerary</h2>
            <ol className="relative mt-6 grid gap-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:border-l-2 before:border-dashed before:border-navy/30">
              {p.itinerary.map((line, i) => {
                const [day, ...rest] = line.split(":");
                return (
                  <li key={i} className="relative flex gap-4">
                    <span className="z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-paper">{i + 1}</span>
                    <div className="card flex-1 px-5 py-3.5">{rest.length ? <><strong className="text-sm text-navy">{day}</strong><p className="text-ink-soft">{rest.join(":").trim()}</p></> : <p>{line}</p>}</div>
                  </li>
                );
              })}
            </ol>
          </article></Reveal>}

          <Reveal><article id="included" className="grid gap-8 border-t border-line py-8 sm:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold">What&rsquo;s included</h2>
              <ul className="mt-4 grid gap-2.5">{p.inclusions.map((x) => <li key={x} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 rounded-full bg-navy-wash p-0.5 text-navy" />{x}</li>)}</ul>
            </div>
            <div>
              <h2 className="text-2xl font-semibold">Not included</h2>
              <ul className="mt-4 grid gap-2.5">{p.exclusions.map((x) => <li key={x} className="flex gap-2.5"><X size={18} className="mt-0.5 shrink-0 rounded-full bg-danger/10 p-0.5 text-danger" />{x}</li>)}</ul>
            </div>
          </article></Reveal>

          {p.lat != null && p.lng != null && <article id="getting-there" className="border-t border-line py-8"><GettingThere name={p.location} lat={p.lat} lng={p.lng} /></article>}

          {p.travelTips.length > 0 && <Reveal><article id="tips" className="my-4 rounded-3xl bg-peach-wash p-7">
            <h2 className="flex items-center gap-2 text-2xl font-semibold"><Lightbulb size={22} className="text-navy" /> Travel tips from locals</h2>
            <ul className="mt-4 grid gap-2 text-ink-soft">{p.travelTips.map((t) => <li key={t}>• {t}</li>)}</ul>
            <Link href="/guide" className="mt-4 inline-block text-sm font-semibold text-navy hover:underline">Read the full traveller guide →</Link>
          </article></Reveal>}

          <Reviews packageId={p.id} initial={p.reviews} count={p.ratingCount} />
        </div>

        <aside><div className="sticky top-24"><BookingCard p={p} date={String(searchParams.date ?? "")} people={Number(searchParams.people)} />
          {p.agencyId && <details className="card mt-4 p-5"><summary className="cursor-pointer font-semibold">Ask {p.agencyName}</summary><div className="mt-4"><AskAgency agencyId={p.agencyId} name={p.agencyName} tripId={p.id} /></div></details>}</div></aside>
      </section>
    </>
  );
}

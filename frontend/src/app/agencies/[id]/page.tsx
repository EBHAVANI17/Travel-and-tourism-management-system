import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarDays, Globe, Languages, MapPin, MessageCircle, Navigation, Phone, Star } from "lucide-react";
import { serverGet } from "@/lib/server-api";
import type { AgencyPage as A } from "@/lib/types";
import { rating } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { PackageCard } from "@/components/PackageCard";
import { Stars } from "@/components/Stars";
import { AskAgency } from "@/components/agency/AskAgency";

export const dynamic = "force-dynamic";

const load = (id: string) => (/^\d{1,18}$/.test(id) ? serverGet<A>(`/agencies/${id}`, 10) : Promise.resolve(null));

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const a = await load(params.id);
  return a ? { title: a.name, description: a.contact?.about ?? `Trips by ${a.name} on Travvy.` } : { title: "Agency not found" };
}

export default async function AgencyPage({ params }: { params: { id: string } }) {
  const a = await load(params.id);
  if (!a) notFound();
  const c = a.contact;
  const row = "flex min-h-11 items-start gap-3 py-2 text-[15px]";
  const link = "underline-offset-4 hover:underline";
  return (
    <>
      <PageHeader eyebrow={c ? `${c.city}, ${c.country}` : "Travel agency"} title={a.name}>
        <p className="flex flex-wrap gap-2 text-sm font-semibold">
          <span className="chip gap-1.5"><Star size={14} className="text-sun" fill="currentColor" aria-hidden /> {rating(a.ratingAvg, a.ratingCount)}{a.ratingCount > 0 && ` (${a.ratingCount})`}</span>
          {a.verified && <span className="chip gap-1.5"><BadgeCheck size={14} aria-hidden /> Verified</span>}
        </p>
      </PageHeader>
      <section className="container mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <aside className="grid gap-5 self-start lg:sticky lg:top-24 lg:order-2">
          {c && <div className="card p-5">
            <h2 className="text-xl">Contact</h2>
            <ul className="mt-2">
              <li className={row}><MapPin size={18} className="mt-0.5 shrink-0" aria-hidden /><span>{c.address}<br />{c.city}, {c.country}</span></li>
              <li><a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`} className={`${row} ${link}`}><Phone size={18} className="mt-0.5 shrink-0" aria-hidden /> {c.phone}</a></li>
              {c.whatsapp && <li><a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className={`${row} ${link}`}><MessageCircle size={18} className="mt-0.5 shrink-0" aria-hidden /> WhatsApp</a></li>}
              {c.website && <li><a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className={`${row} ${link}`}><Globe size={18} className="mt-0.5 shrink-0" aria-hidden /> <span className="break-all">{c.website.replace(/^https?:\/\/(www\.)?|\/$/g, "")}</span></a></li>}
              {c.languages && <li className={row}><Languages size={18} className="mt-0.5 shrink-0" aria-hidden /> {c.languages}</li>}
              {c.sinceYear && <li className={row}><CalendarDays size={18} className="mt-0.5 shrink-0" aria-hidden /> Since {c.sinceYear}</li>}
            </ul>
            {c.lat != null && c.lng != null && <a href={`/directions?to=${c.lat},${c.lng}&name=${encodeURIComponent(a.name)}`} className="btn-ghost mt-3 w-full"><Navigation size={16} aria-hidden /> Directions</a>}
          </div>}
          <div id="ask" className="card scroll-mt-24 p-5"><h2 className="mb-3 text-xl">Ask the agency</h2><AskAgency agencyId={a.id} name={a.name} trips={a.trips} /></div>
        </aside>
        <div className="min-w-0">
          {c?.about && <p className="mb-8 max-w-2xl whitespace-pre-line text-lg text-ink-soft">{c.about}</p>}
          <h2 className="text-2xl">Trips</h2>
          {a.trips.length === 0 ? <p className="card mt-4 p-8 text-center text-ink-muted">No trips listed yet. Ask them what they can plan for you.</p>
            : <div className="mt-4 grid gap-5 sm:grid-cols-2">{a.trips.map((p) => <PackageCard key={p.id} p={p} />)}</div>}
          {a.reviews.length > 0 && <><h2 className="mt-10 text-2xl">Reviews</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">{a.reviews.map((r) => (
              <li key={r.id} className="card p-5"><Stars value={r.rating} /><p className="mt-2 text-ink-soft">{r.comment}</p><p className="mt-3 text-sm text-ink-muted">{r.authorName}, {r.packageName}</p></li>))}</ul></>}
        </div>
      </section>
    </>
  );
}

import Link from "next/link";
import { PHOTO } from "@/lib/photos";
import { PageHeader } from "@/components/PageHeader";
import { PackingList } from "@/components/PackingList";
import { Reveal } from "@/components/Motion";

export const metadata = { title: "Traveller guide" };

const sections: { id: string; title: string; items?: string[]; body?: React.ReactNode }[] = [
  { id: "before", title: "Before you book", items: [
    "Read the full itinerary and the “Not included” list so you know the real cost.",
    "Check reviews: on Travvy they only come from people who actually booked.",
    "Match the trip pace to your group: adventure trips involve long walks or treks.",
    "Book flights and popular sights early for school holidays and festival dates."] },
  { id: "packing", title: "Packing checklist", body: <PackingList /> },
  { id: "documents", title: "Documents & money", items: [
    "Check your passport: many countries want six months left on it after you arrive.",
    "Check visa rules on the official government site of the country you are visiting, and apply early.",
    "Tell your bank you are travelling. Carry some local cash for markets, small towns and tips.",
    "Keep digital copies of your IDs and your Travvy booking reference."] },
  { id: "safety", title: "Safety & health", items: [
    "Find out if tap water is safe to drink. If in doubt, choose bottled or filtered water.",
    "Follow lifeguard flags at beaches; seas are rough in the monsoon.",
    "Share your itinerary with family, and save the local emergency number: 112 works in India, the EU and many other countries, 911 in the US and Canada, 999 in the UK.",
    "Use the transport in your package or licensed taxis and app cabs.",
    "Buy travel insurance that covers medical care abroad and the activities you plan."] },
  { id: "seasons", title: "When to go", body: (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-mist text-xs uppercase tracking-wider text-ink-muted"><tr><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Best months</th><th className="px-4 py-3">Avoid</th></tr></thead>
        <tbody>{[["Bali", "Apr – Oct", "Dec – Feb (rainy)"], ["Paris", "Apr – Jun, Sep", "Aug (many small places close)"], ["Kyoto & Tokyo", "Mar – May, Oct – Nov", "Jun – Aug (hot, humid)"], ["Masai Mara", "Jul – Oct, Jan – Feb", "Apr – May (long rains)"], ["Machu Picchu", "May – Sep", "Jan – Feb (heavy rain)"], ["Dubai", "Nov – Mar", "Jun – Sep (very hot)"], ["Goa & Gokarna", "Nov – Feb", "Jun – Sep (monsoon)"], ["Kerala", "Sep – Mar", "Peak monsoon, Jun – Jul"], ["Rajasthan", "Oct – Mar", "Apr – Jun (very hot)"], ["Gujarat (Kutch, Gir)", "Nov – Feb", "Gir is closed mid-Jun to mid-Oct"]]
          .map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c) => <td key={c} className="px-4 py-3">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>) },
  { id: "etiquette", title: "Local etiquette", items: [
    "Dress modestly and remove shoes at temples, mosques and homes.",
    "Ask before photographing people or inside religious sites.",
    "Bargain politely in markets, but not in fixed-price shops.",
    "Respect wildlife: no feeding, no flash, and keep quiet on safaris."] },
  { id: "help", title: "Getting help", body: (
    <p className="text-ink-soft">Something not right on your trip? Contact your agency first using the details in your confirmation, or reach a Travvy travel expert. You can cancel any booking online before its travel date from <Link href="/trips" className="font-semibold text-navy">My trips</Link>.</p>) },
];

export default function GuidePage() {
  return (
    <>
      <PageHeader image={PHOTO.hiker} eyebrow="Traveller guide" title={<>Travel <em>smarter</em>, safer and happier</>}
        text="Practical guidance our travel experts share with every Travvy guest, before, during and after the trip." />
      <section className="container mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Guide sections" className="card sticky top-24 hidden h-fit gap-1 p-3 lg:grid">
          {sections.map((s, i) => <a key={s.id} href={`#${s.id}`} className="rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-mist hover:text-ink">{i + 1}. {s.title}</a>)}
        </nav>
        <div className="grid gap-4">
          {sections.map((s, i) => (
            <Reveal key={s.id}>
              <article id={s.id} className="card p-7">
                <h2 className="text-2xl font-semibold"><em>{i + 1}.</em> {s.title}</h2>
                <div className="mt-4">
                  {s.items ? <ul className="grid gap-2 text-ink-soft">{s.items.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy" />{t}</li>)}</ul> : s.body}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}

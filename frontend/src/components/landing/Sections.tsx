import Link from "next/link";
import { BadgeCheck, CalendarCheck, Car, Compass, Headphones, Hotel, IndianRupee, Map, RotateCcw, Search, ShieldCheck, Store } from "lucide-react";
import type { Review } from "@/lib/types";
import { Reveal } from "../Motion";
import { Stars } from "../Stars";

const steps = [
  { icon: Search, title: "Discover", text: "Filter by destination, style, budget and days. Every trip shows its full itinerary." },
  { icon: Compass, title: "Compare", text: "All-in prices per person, what's included and excluded, and verified reviews." },
  { icon: CalendarCheck, title: "Book securely", text: "Pick a date and group size, see the total instantly and get a reference straight away." },
  { icon: Map, title: "Travel supported", text: "Packing lists, local tips and help on call. Cancel free online before you travel." },
];

const promises = [
  { icon: IndianRupee, title: "Transparent pricing", text: "One per-person price with inclusions listed. No surprises at checkout." },
  { icon: BadgeCheck, title: "Verified partners", text: "Agencies, hotels and rental shops are reviewed. Reviews only come from real bookings." },
  { icon: RotateCcw, title: "Flexible cancellation", text: "Cancel online any time before departure, straight from My trips." },
  { icon: Headphones, title: "Help on call", text: "Real people to help with delays, changes or emergencies." },
  { icon: Map, title: "Local guidance", text: "Best season, safety notes, packing tips and etiquette for each place." },
  { icon: ShieldCheck, title: "Safe & private", text: "Secure accounts, and your location is never stored without consent." },
];

export function HowItWorks() {
  return (
    <section id="how" className="container py-24">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">From daydream to departure in <span className="text-moss">four steps</span></h2>
      </Reveal>
      <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.1}>
            <li className="card relative h-full p-6 transition hover:-translate-y-1">
              <span className="absolute right-6 top-6 text-4xl font-semibold text-line">0{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-moss-wash text-moss"><s.icon size={22} /></span>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{s.text}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

export function Promise() {
  return (
    <section className="container grid gap-12 pb-24 lg:grid-cols-[0.8fr_1.2fr]">
      <Reveal>
        <p className="eyebrow">The Travvy promise</p>
        <h2 className="mt-4 text-4xl font-semibold leading-tight">Everything a traveller asks for, <span className="text-moss">built in</span></h2>
        <p className="mt-4 text-ink-soft">These are the things travellers want to know before they hand over their money, so every trip on Travvy has them.</p>
      </Reveal>
      <div className="grid gap-4 sm:grid-cols-2">
        {promises.map((p, i) => (
          <Reveal key={p.title} delay={(i % 2) * 0.08}>
            <div className="card flex h-full gap-4 p-5 transition hover:border-moss/40">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-lime text-ink"><p.icon size={20} /></span>
              <div><h3 className="font-semibold">{p.title}</h3><p className="mt-1 text-sm text-ink-muted">{p.text}</p></div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Testimonials({ items }: { items: Review[] }) {
  if (!items.length) return null;
  return (
    <section className="px-3 sm:px-5">
      <div className="rounded-[2.5rem] bg-moss-dark px-6 py-20 text-paper sm:px-10 lg:px-14">
        <Reveal className="text-center">
          <p className="eyebrow bg-paper/10 text-lime">Traveller stories</p>
          <h2 className="mt-4 text-4xl font-semibold">Real reviews from real trips</h2>
        </Reveal>
        <div className="mt-12 flex flex-wrap justify-center gap-5">
          {items.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.1} className="w-full md:w-[calc((100%-2.5rem)/3)]">
              <figure className="h-full rounded-3xl border border-paper/10 bg-paper/5 p-7">
                <Stars value={r.rating} />
                <blockquote className="mt-4 text-[15px] leading-relaxed text-paper/90">&ldquo;{r.comment}&rdquo;</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-lime font-bold text-ink">{r.authorName[0]}</span>
                  <span><strong className="block text-sm">{r.authorName}</strong><span className="text-xs text-paper/60">{r.packageName}</span></span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Partners() {
  const types = [
    { icon: Store, title: "Travel agencies", text: "List packages, receive bookings, confirm and track revenue.", live: true },
    { icon: Hotel, title: "Hotels & homestays", text: "List rooms with nightly prices; travellers visiting nearby places book them.", live: true },
    { icon: Car, title: "Vehicle rentals", text: "Scooters, bikes and cars booked by nearby travellers.", live: true },
  ];
  return (
    <section id="partners" className="container py-24">
      <div className="grid gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">For partners</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight">Grow your business with <span className="text-moss">Travvy</span></h2>
          <p className="mt-4 max-w-md text-ink-soft">Reach travellers directly, with no heavy commissions. Manage listings and bookings from one simple console.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register?type=agency" className="btn-primary">List your agency free</Link>
            <Link href="/register?type=hotel" className="btn-ghost">List your hotel or homestay</Link>
            <Link href="/register?type=rental" className="btn-ghost">List your rental shop</Link>
          </div>
        </Reveal>
        <div className="grid gap-4">
          {types.map((t, i) => (
            <Reveal key={t.title} delay={i * 0.1}>
              <div className="card flex items-center gap-5 p-5">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-moss-wash text-moss"><t.icon size={24} /></span>
                <div className="flex-1"><h3 className="font-semibold">{t.title}</h3><p className="text-sm text-ink-muted">{t.text}</p></div>
                <span className={t.live ? "rounded-full bg-moss px-3 py-1 text-[11px] font-bold text-paper" : "rounded-full bg-lime px-3 py-1 text-[11px] font-bold text-ink"}>{t.live ? "Live" : "Coming soon"}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const faqs = [
  ["Is the price per person final?", "Yes. The price covers everything listed under \u201cWhat\u2019s included\u201d. Items under \u201cNot included\u201d (usually flights and some meals) are paid separately."],
  ["How do I cancel a booking?", "Open My trips and press Cancel on any pending or confirmed booking before its travel date."],
  ["When is my booking confirmed?", "You get a booking reference immediately. The agency then confirms your dates, usually within a few hours, and the status updates in My trips."],
  ["Can I book a hotel or homestay near where I'm going?", "Yes. Under Stays, pick a landmark (or your location) and your dates, and Travvy shows hotels, homestays and hostels nearby with the full price for your dates and how many rooms are left. Book online, pay at check-in or online, and cancel free until the day before. Every place page also shows stays within 3 km."],
  ["How do I pay, and what if plans change?", "Nothing is charged when you book. Pay online from your booking page by UPI, card or netbanking through Razorpay (Travvy never sees your card details), or pay the agency, hotel or shop directly. If a booking you paid for is cancelled, by you or by the partner, the money goes back to the same account automatically. You get an email at each step, and partners get an SMS for new requests."],
  ["Can I rent a scooter or car?", "Yes. Under Rentals, pick where and when you need it and Travvy shows local shops with the price for your exact times and what's free. Book online, then pay the rent at the shop or online; the refundable deposit is paid at the shop. Bring your driving licence and ID (foreign visitors need an International Driving Permit), or choose a car with a driver."],
  ["How does Explore nearby work?", "Share your location (or pick a landmark) and Travvy lists places around you with the road distance, travel time and an estimated fare for walking, metro, auto or cab. Directions open in Google Maps. Your position is rounded to about 100 m and never stored."],
  ["Who can write reviews?", "Only travellers who booked that trip. This keeps ratings honest."],
  ["I run an agency, hotel or rental. How do I join?", "Agencies, hotels, homestays, hostels and vehicle rental shops can all sign up and list today. Pick your account type when you register; Travvy checks new partners before they get the Verified badge."],
];

export function Faq() {
  return (
    <section id="faq" className="container max-w-3xl pb-8">
      <Reveal className="text-center">
        <p className="eyebrow">Questions</p>
        <h2 className="mt-4 text-4xl font-semibold">Good to know before you go</h2>
      </Reveal>
      <div className="mt-10 grid gap-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="card group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {q}<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lime text-lg transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-ink-soft">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

import Link from "next/link";
import { ArrowRight, Car, Hotel, Store } from "lucide-react";
import { Reveal } from "../Motion";
import { ContactCard } from "./ContactCard";

const types = [
  { icon: Store, title: "Travel agencies", text: "List packages, confirm bookings and track revenue.", href: "/register?type=agency", cta: "List your agency" },
  { icon: Hotel, title: "Hotels and homestays", text: "List rooms by the night for travellers visiting nearby places.", href: "/register?type=hotel", cta: "List your property" },
  { icon: Car, title: "Vehicle rentals", text: "Rent out scooters, bikes and cars to travellers around you.", href: "/register?type=rental", cta: "List your shop" },
];

export function Partners() {
  return (
    <section id="partners" className="container pt-16 lg:pt-[104px]">
      <Reveal>
        <div className="rounded-4xl bg-peach/60 px-6 py-12 sm:px-10 lg:px-14">
          <h2 className="max-w-xl text-3xl leading-[1.12] lg:text-[2.75rem]">Run a travel business? <em>Meet your next guests.</em></h2>
          <ul className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-0 lg:divide-x lg:divide-ink/15">
            {types.map((t) => (
              <li key={t.title} className="lg:px-8 lg:first:pl-0 lg:last:pr-0">
                <t.icon size={28} strokeWidth={1.5} aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{t.title}</h3>
                <p className="mt-1 text-ink-soft">{t.text}</p>
                <Link href={t.href} className="group mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">{t.cta} <ArrowRight size={16} className="transition group-hover:translate-x-1" /></Link>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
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
  ["How does Explore nearby work?", "Share your location, or type any city in the world, and Travvy lists places around it with the road distance, the travel time and, where we know local prices, an estimated fare in local money. Directions open in Google Maps. Your position is rounded to about 100 m and never saved with your name or account."],
  ["Who can write reviews?", "Only travellers who booked that trip. This keeps ratings honest."],
  ["I run an agency, hotel or rental. How do I join?", "Agencies, hotels, homestays, hostels and vehicle rental shops can all sign up and list today. Pick your account type when you register; Travvy checks new partners before they get the Verified badge."],
];

export function Faq() {
  return (
    <section id="faq" className="container grid items-start gap-12 pt-16 lg:grid-cols-[1.35fr_1fr] lg:pt-[104px]">
      <div>
        <h2 className="text-3xl leading-[1.12] lg:text-[2.75rem]">Good to know <em>before you go</em></h2>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {faqs.map(([q, a]) => (
            <details key={q} className="group [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold">
                {q}<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-wash text-lg font-normal transition group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="max-w-[65ch] pb-5 text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </div>
      <div className="lg:sticky lg:top-28"><ContactCard /></div>
    </section>
  );
}

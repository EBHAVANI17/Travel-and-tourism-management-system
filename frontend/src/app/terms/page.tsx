import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata = { title: "Terms of use", description: "The terms for using Travvy as a traveller or a partner business." };

const sections: LegalSection[] = [
  { id: "about", title: "About these terms", body: <>
    <p>These terms are an agreement between you and {SITE.legalName}, {SITE.address}, for using {SITE.brand}. By creating an account or booking you accept them. If you use {SITE.brand} for a business, you accept them for that business.</p>
  </> },
  { id: "what", title: "What Travvy does", body: <>
    <p>{SITE.brand} is a marketplace. Travel agencies, hotels, homestays and rental shops (&ldquo;partners&rdquo;) list their services, and travellers book them. The partner provides the trip, stay or vehicle and is responsible for it. We check partners before showing a Verified badge, but we don&rsquo;t run the services ourselves.</p>
    <p>Travel times, distances and fares in Explore nearby are estimates to help you plan, not quotes.</p>
  </> },
  { id: "account", title: "Your account", body: <>
    <ul>
      <li>You must be 18 or older and give true details.</li>
      <li>Keep your password private. You&rsquo;re responsible for what happens in your account; tell us at once if you think someone else has used it.</li>
      <li>You can delete your account at any time from <Link href="/account">Your account</Link>.</li>
    </ul>
  </> },
  { id: "booking", title: "Bookings and prices", body: <>
    <ul>
      <li>A booking is a request until the partner confirms it. You&rsquo;ll see the status change and get an email.</li>
      <li>Prices are set by partners and include taxes unless the listing says otherwise. The total shown when you book is the total you pay.</li>
      <li>Read what&rsquo;s included and not included, house rules and licence requirements before booking. Bring the ID the listing asks for.</li>
    </ul>
  </> },
  { id: "payment", title: "Payment and delivery", body: <>
    <ul>
      <li>You can pay online through Razorpay (UPI, cards, netbanking), or pay the partner directly where the booking allows it. Nothing is charged when you make a booking request.</li>
      <li>Online payments are checked with Razorpay before they count. You get a receipt by email.</li>
      <li>Services are delivered in person by the partner on the booked dates: the tour, the stay, or the vehicle at pick-up. Nothing is shipped.</li>
    </ul>
  </> },
  { id: "cancel", title: "Cancellations and refunds", body: <>
    <p>See the <Link href="/refunds">cancellation and refund policy</Link>. In short: cancel for free until the day before (packages and stays) or until pick-up (rentals), and online payments are refunded in full, automatically.</p>
  </> },
  { id: "partners", title: "Partners", body: <>
    <ul>
      <li>Listings must be accurate and kept up to date: prices, availability, photos, location and rules.</li>
      <li>Respond to requests promptly, honour confirmed bookings, and don&rsquo;t charge again for amounts paid online.</li>
      <li>Hold the licences, registrations and insurance your business needs, including GST where it applies.</li>
      <li>We collect online payments for you and pay them out, less our fee, after the booking has ended and you&rsquo;ve marked it completed. Your Payouts page shows the fee and every booking. We may hold a payment while we look into a complaint.</li>
      <li>Use travellers&rsquo; details only to serve their booking.</li>
    </ul>
  </> },
  { id: "conduct", title: "Fair use", body: <>
    <p>Don&rsquo;t post false or offensive content, write reviews for trips you didn&rsquo;t take, scrape the site, try to break its security, or use it for anything unlawful. Reviews can only come from people who booked. We may remove content or close accounts that break these terms.</p>
  </> },
  { id: "liability", title: "Our responsibility", body: <>
    <p>We work to keep {SITE.brand} accurate and available, but can&rsquo;t promise it will never be interrupted. As far as the law allows, we aren&rsquo;t responsible for a partner&rsquo;s services or for indirect losses, and our total liability for a booking is limited to the amount you paid through {SITE.brand} for it. Nothing here limits your rights under the Consumer Protection Act, 2019.</p>
  </> },
  { id: "law", title: "Law and disputes", body: <>
    <p>Indian law applies. Please contact us first: most problems are solved quickly. Our <Link href="/privacy#grievance">grievance officer</Link> handles complaints. Courts in Bengaluru, Karnataka have jurisdiction.</p>
  </> },
  { id: "changes", title: "Changes", body: <>
    <p>We may update these terms. We&rsquo;ll change the date above and tell you by email about important changes before they apply.</p>
  </> },
];

export default function TermsPage() {
  return <LegalPage eyebrow="Legal" title="Terms of use" intro="The rules for travellers and partners using Travvy, in plain language." sections={sections} />;
}

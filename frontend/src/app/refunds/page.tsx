import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata = { title: "Cancellation and refund policy", description: "When you can cancel a Travvy booking for free, and how and when refunds reach you." };

const sections: LegalSection[] = [
  { id: "free", title: "Free cancellation", body: <>
    <p>You can cancel from <Link href="/trips">My trips</Link> or the booking page, with no fee:</p>
    <ul>
      <li><strong>Tour packages:</strong> until the day before the travel date.</li>
      <li><strong>Hotels, homestays and hostels:</strong> until the day before check-in.</li>
      <li><strong>Vehicle rentals:</strong> until the pick-up time.</li>
    </ul>
    <p>After that, the booking can&rsquo;t be cancelled online. Speak to the partner; their own policy applies to late changes and no-shows.</p>
  </> },
  { id: "paid", title: "If you paid online", body: <>
    <ul>
      <li>When you cancel in time, or the partner declines or cancels your booking, we refund <strong>the full amount</strong>. No fees are deducted.</li>
      <li>The refund starts automatically, within minutes, to the same card, UPI account or bank you paid with.</li>
      <li>Banks usually take <strong>5&ndash;7 working days</strong> to show it. UPI refunds are often faster.</li>
      <li>You&rsquo;ll get an email when the refund is sent, with its refund ID.</li>
      <li>If a payment reaches us for a booking that was already cancelled, we refund that too.</li>
    </ul>
  </> },
  { id: "partner", title: "If you pay the partner directly", body: <>
    <p>When you choose to pay at check-in, at pick-up or to the agency, Travvy takes no money and the partner handles any payment or refund. The refundable deposit for a rental is always paid to, and returned by, the shop.</p>
  </> },
  { id: "changes", title: "Changing a booking", body: <>
    <p>To change dates or group size, cancel (free within the times above) and book again, or ask the partner, who can confirm changes by phone.</p>
  </> },
  { id: "help", title: "Refund not arrived?", body: <>
    <p>Check the status on the booking page (&ldquo;Refund on its way&rdquo; or &ldquo;Refunded&rdquo;). If it has been more than 7 working days since the refund email, write to us with your booking reference and the refund ID and we&rsquo;ll chase it with the bank.</p>
  </> },
];

export default function RefundsPage() {
  return <LegalPage eyebrow="Legal" title="Cancellation and refund policy" intro="Plans change. Here's exactly when you can cancel for free and how you get your money back." sections={sections} />;
}

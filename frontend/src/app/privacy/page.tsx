import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy policy", description: "What Travvy collects, why, who we share it with, and how to download or delete your data." };

const sections: LegalSection[] = [
  { id: "who", title: "Who we are", body: <>
    <p>{SITE.brand} is run by {SITE.legalName}, {SITE.address} (&ldquo;we&rdquo;). We are the data fiduciary for the personal data described here, under India&rsquo;s Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.</p>
  </> },
  { id: "collect", title: "What we collect", body: <>
    <ul>
      <li><strong>Your account:</strong> name, username, email, phone number (optional), password (stored only as a one-way hash), and for businesses the business name.</li>
      <li><strong>Your bookings:</strong> what you booked, dates, group size, the contact phone and any notes or requests you add.</li>
      <li><strong>Payments:</strong> amount, status and the payment and refund IDs from Razorpay. The card, UPI or bank details you pay with go straight to Razorpay; we never see or store them.</li>
      <li><strong>Partners&rsquo; bank details:</strong> the account or UPI ID a business wants to be paid to, stored encrypted and used only to pay it.</li>
      <li><strong>Reviews and messages</strong> you write, including messages to travel agencies, and the contact form.</li>
      <li><strong>Location, only when you allow it:</strong> in Explore nearby, Stays and Rentals your browser&rsquo;s location is rounded to about 100 m, used for that search and not stored with your name or account. To find places in a new area we remember only that a 5 km square was looked up, not who asked. For directions, our server passes the rounded start and the destination to a route service, without your name or your IP address. While you are guided live, your exact position is used only inside your browser.</li>
      <li><strong>Technical logs:</strong> IP address, pages requested and errors, kept for security and to fix problems.</li>
    </ul>
  </> },
  { id: "why", title: "Why we use it", body: <>
    <ul>
      <li>To create your account, take your bookings to the agency, hotel or rental shop, and let them contact you about them.</li>
      <li>To take payments and send refunds.</li>
      <li>To send you service messages by email and SMS: request received, confirmed, cancelled, receipts and refunds.</li>
      <li>To keep the platform safe: stopping fraud, abuse and repeated sign-in attempts.</li>
      <li>To meet legal duties, such as keeping tax records.</li>
    </ul>
    <p>We use your data because you asked for the service (your consent and the booking you make), and where the law requires it. We don&rsquo;t sell it, and we don&rsquo;t send marketing messages.</p>
  </> },
  { id: "share", title: "Who we share it with", body: <>
    <ul>
      <li><strong>The partner you book with</strong> (agency, hotel, homestay or rental shop) gets your name, phone, email and the booking details, so they can serve you.</li>
      <li><strong>An agency you write to</strong> sees your name and your messages, not your phone or email. An agency&rsquo;s own page, with its address and phone, is public.</li>
      <li><strong>Razorpay</strong> processes online payments and refunds.</li>
      <li><strong>Email and SMS providers</strong> deliver our messages to you.</li>
      <li><strong>OpenStreetMap services</strong> supply the map and places around a point. We ask for a 5 km square, without your name or exact position. The map pictures load straight to your browser, so that service sees your IP address. The 3D map loads the same way from OpenFreeMap, with heights of hills from Amazon Web Services. Google&rsquo;s 3D map loads only when you switch it on; Google then sees your IP address and the area you look at, which follows you while you are guided live.</li>
      <li><strong>Our hosting provider</strong> stores the data on servers we control.</li>
      <li><strong>Authorities</strong>, only when Indian law requires it.</li>
    </ul>
  </> },
  { id: "cookies", title: "Cookies and storage", body: <>
    <p>We use one cookie, <code>travvy_session</code>, to keep you signed in. It&rsquo;s essential, HTTP-only and expires after 24 hours. Your packing checklist and the trips and stays you save with the heart stay only on your device. We don&rsquo;t use advertising or tracking cookies.</p>
  </> },
  { id: "keep", title: "How long we keep it", body: <>
    <ul>
      <li>Your account: until you delete it.</li>
      <li>Booking and payment records: as long as tax and consumer law require (usually 8 years). When you delete your account we remove your name and contact details from them.</li>
      <li>Email and SMS logs: 180 days. Contact-form messages, and conversations with agencies nobody has written in: 2 years. Deleting your account deletes your conversations.</li>
      <li>Technical logs: rotated automatically and kept for a few weeks at most.</li>
    </ul>
  </> },
  { id: "rights", title: "Your rights", body: <>
    <ul>
      <li><strong>Get a copy</strong> of your data: <Link href="/account">Your account</Link> &rarr; Download your data.</li>
      <li><strong>Delete</strong> your account: <Link href="/account">Your account</Link> &rarr; Delete your account.</li>
      <li><strong>Correct</strong> your name and phone: <Link href="/account">Your account</Link> &rarr; Edit. To correct anything else, or to <strong>withdraw consent</strong>, write to us.</li>
      <li><strong>Nominate</strong> someone to act for you if you can&rsquo;t: write to us.</li>
    </ul>
    <p>We answer within 30 days. If you&rsquo;re not happy with our answer you can complain to the Data Protection Board of India.</p>
  </> },
  { id: "security", title: "Security", body: <>
    <p>The site uses HTTPS. Passwords are hashed with bcrypt, sessions are signed and time-limited, sign-in attempts are limited, and payments are verified with the gateway&rsquo;s signatures. Access to the database and its backups is restricted to the people who run the service. If a breach affects you, we&rsquo;ll tell you and the Data Protection Board as the law requires.</p>
  </> },
  { id: "children", title: "Children", body: <>
    <p>You must be 18 or older to create an account. Children can travel on a booking made by a parent or guardian.</p>
  </> },
  { id: "grievance", title: "Grievance officer", body: <>
    <p>{SITE.grievanceOfficer}, {SITE.legalName}, {SITE.address}. Email <a href={`mailto:${SITE.grievanceEmail}`}>{SITE.grievanceEmail}</a>. We acknowledge complaints within 48 hours and resolve them within 30 days.</p>
  </> },
  { id: "changes", title: "Changes", body: <>
    <p>If we change this policy we&rsquo;ll update the date above, and email you first if the change matters to how we use your data.</p>
  </> },
];

export default function PrivacyPage() {
  return <LegalPage eyebrow="Legal" title="Privacy policy" intro="What we collect, why, who sees it, and how you stay in control." sections={sections} />;
}

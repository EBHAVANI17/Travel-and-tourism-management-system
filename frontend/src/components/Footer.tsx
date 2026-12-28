import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  const cols = [
    { title: "Travel", links: [["All packages", "/packages"], ["Explore nearby", "/explore"], ["Hotels & homestays", "/stays"], ["Rent a scooter or car", "/rentals"], ["Beach escapes", "/packages?category=Beach"], ["Heritage tours", "/packages?category=Heritage"], ["Traveller guide", "/guide"]] },
    { title: "Partners", links: [["List your agency", "/register?type=agency"], ["List your rental shop", "/register?type=rental"], ["List your hotel or homestay", "/register?type=hotel"], ["Partner console", "/partner"], ["Talk to us", "/contact"]] },
    { title: "Support", links: [["My trips", "/trips"], ["Your account", "/account"], ["FAQs", "/#faq"], ["Contact us", "/contact"], ["Cancellations & refunds", "/refunds"], ["Privacy", "/privacy"], ["Terms", "/terms"]] },
  ];
  return (
    <footer className="mt-24 border-t border-line bg-paper">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-ink-muted">Verified trips, honest prices and real people on call, from the first idea to the ride home.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="mb-3 text-sm font-semibold">{c.title}</h4>
            <ul className="grid gap-2 text-sm text-ink-muted">
              {c.links.map(([label, href]) => <li key={href}><Link href={href} prefetch={href.startsWith("/trips") || href.startsWith("/account") || href.startsWith("/partner") || href.startsWith("/rental-partner") || href.startsWith("/hotel-partner") ? false : undefined} className="hover:text-moss">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="container flex flex-wrap justify-between gap-3 border-t border-line py-6 text-xs text-ink-muted">
        <span>© {new Date().getFullYear()} Travvy. All rights reserved.</span>
        <span>Made for travellers across India</span>
      </div>
    </footer>
  );
}

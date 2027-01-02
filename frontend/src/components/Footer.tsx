import Link from "next/link";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";

const PRIVATE = ["/trips", "/account", "/partner"];
const cols = [
  { title: "Explore", links: [["All packages", "/packages"], ["Travel agencies", "/agencies"], ["Explore nearby", "/explore"], ["Restaurants & cafés", "/explore?show=food"], ["Hotels & homestays", "/stays"], ["Scooters, bikes & cars", "/rentals"], ["Traveller guide", "/guide"], ["Saved", "/saved"]] },
  { title: "Partners", links: [["List your agency", "/register?type=agency"], ["List your hotel or homestay", "/register?type=hotel"], ["List your rental shop", "/register?type=rental"], ["Partner console", "/partner"]] },
  { title: "Support", links: [["My trips", "/trips"], ["Your account", "/account"], ["FAQs", "/#faq"], ["Cancellations & refunds", "/refunds"]] },
];

export function Footer() {
  const link = "inline-flex min-h-8 items-center text-paper/75 underline-offset-4 hover:text-paper hover:underline";
  return (
    <footer className="app:hidden mt-24 overflow-hidden text-paper lg:mt-32">
      <div className="h-10 rounded-t-[50%] bg-navy sm:h-16 lg:h-20" aria-hidden />
      <div className="-mt-px bg-navy">
        <div className="container grid grid-cols-2 gap-x-6 gap-y-10 pb-12 pt-6 text-sm lg:grid-cols-[1.5fr_1fr_1.1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <Logo light className="h-16" />
            <p className="mt-4 max-w-xs text-paper/75">Trips, stays and rides from local partners around the world, with the full price up front.</p>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="mb-2 font-semibold">{c.title}</h3>
              <ul>{c.links.map(([label, href]) => <li key={href}><Link href={href} prefetch={PRIVATE.some((p) => href.startsWith(p)) ? false : undefined} className={link}>{label}</Link></li>)}</ul>
            </div>
          ))}
          <div className="col-span-2 sm:col-span-1">
            <h3 className="mb-2 font-semibold">Contact</h3>
            <ul>
              <li><Link href="/contact" className={link}>Contact us</Link></li>
              {SITE.supportEmail && <li><a href={`mailto:${SITE.supportEmail}`} className={`${link} break-all`}>{SITE.supportEmail}</a></li>}
              {SITE.supportPhone && <li><a href={`tel:${SITE.supportPhone.replace(/\s/g, "")}`} className={link}>{SITE.supportPhone}</a></li>}
            </ul>
          </div>
        </div>
        <div className="container flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-paper/15 py-6 text-[13px] text-paper/75">
          <span>© {new Date().getFullYear()} Travvy</span>
          <span>Pay by UPI, card, netbanking or at the counter</span>
          <span className="flex gap-5"><Link href="/privacy" className={link}>Privacy</Link><Link href="/terms" className={link}>Terms</Link></span>
        </div>
      </div>
    </footer>
  );
}

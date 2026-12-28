import Link from "next/link";
import { Building2, Mail, Phone, Scale } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { ContactCard } from "@/components/landing/ContactCard";
import { SITE } from "@/lib/site";

export const metadata = { title: "Contact us", description: "Talk to the Travvy team about a trip, a booking, a refund or listing your business." };

export default function ContactPage() {
  const rows: [React.ReactNode, string, React.ReactNode][] = [
    [<Mail key="m" size={18} />, "Email", <a key="e" href={`mailto:${SITE.supportEmail}`} className="font-semibold text-moss">{SITE.supportEmail}</a>],
    ...(SITE.supportPhone ? [[<Phone key="p" size={18} />, "Phone", <a key="t" href={`tel:${SITE.supportPhone.replace(/\s/g, "")}`} className="font-semibold text-moss">{SITE.supportPhone}</a>] as [React.ReactNode, string, React.ReactNode]] : []),
    [<Building2 key="b" size={18} />, "Address", <span key="a">{SITE.legalName}, {SITE.address}</span>],
    [<Scale key="g" size={18} />, "Grievance officer", <span key="o">{SITE.grievanceOfficer} · <a href={`mailto:${SITE.grievanceEmail}`} className="font-semibold text-moss">{SITE.grievanceEmail}</a></span>],
  ];
  return (
    <>
      <PageHeader eyebrow="Contact" title={<>We&rsquo;re here to <span className="text-moss">help</span></>} text="Planning a trip, a question about a booking or a refund, or listing your business: we reply within one working day." />
      <section className="container mt-10 grid gap-6 lg:grid-cols-2">
        <ContactCard />
        <div className="card grid content-start gap-4 p-6">
          <h2 className="text-lg font-semibold">Reach us directly</h2>
          {rows.map(([icon, label, value]) => (
            <div key={label} className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-wash text-moss">{icon}</span>
              <div className="min-w-0 text-sm"><p className="text-ink-muted">{label}</p><p className="break-words">{value}</p></div>
            </div>
          ))}
          <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
            About a booking? Add your reference (like TRV-H000123). Most questions are answered faster on the booking page itself, and in our{" "}
            <Link href="/refunds" className="font-semibold text-moss">refund policy</Link>.
          </p>
        </div>
      </section>
    </>
  );
}

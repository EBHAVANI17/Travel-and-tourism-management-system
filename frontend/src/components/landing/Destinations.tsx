import { MapPin } from "lucide-react";

const places = ["Goa", "Kerala", "Rajasthan", "Gokarna", "Gujarat", "Bengaluru", "Hampi", "Coorg", "Munnar", "Jaipur", "Udaipur", "Pondicherry"];

export function Destinations() {
  return (
    <section className="container flex items-center gap-8 overflow-hidden py-10" aria-label="Popular destinations">
      <span className="hidden shrink-0 text-xs sm:inline font-semibold uppercase tracking-[0.18em] text-ink-muted">Popular with travellers</span>
      <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <div className="flex w-max animate-marquee gap-12">
          {[...places, ...places].map((p, i) => (
            <span key={i} className="inline-flex items-center gap-2 text-lg font-semibold text-ink-muted/70"><MapPin size={16} className="text-moss/60" />{p}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

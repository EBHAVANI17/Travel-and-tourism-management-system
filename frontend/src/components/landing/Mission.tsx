import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BedDouble, Bike, Compass, MapPinned } from "lucide-react";
import { img } from "@/lib/format";
import { Reveal } from "../Motion";

const pillars = [
  { title: "Plan & Book", text: "Verified trips with honest, all-in prices.", icon: Compass, image: "https://images.unsplash.com/photo-1477587458883-47145ed94245", href: "/packages", tag: "" },
  { title: "Explore Nearby", text: "Temples, malls and food around you, with distance and directions.", icon: MapPinned, image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220", href: "/explore", tag: "New" },
  { title: "Stay Close", text: "Hotels, homestays and hostels near where you're going, with the total for your dates.", icon: BedDouble, image: "https://images.unsplash.com/photo-1566073771259-6a8506099945", href: "/stays", tag: "New" },
  { title: "Get Around", text: "Rent a scooter, bike or car from local shops, priced for your exact times.", icon: Bike, image: "https://images.unsplash.com/photo-1517330357046-3ab5a5dd42a1", href: "/rentals", tag: "New" },
];

export function Mission() {
  return (
    <section className="px-3 pt-5 sm:px-5">
      <div className="grid items-center gap-12 rounded-[2.5rem] bg-paper px-6 py-16 sm:px-10 lg:grid-cols-[0.8fr_1.2fr] lg:px-14">
        <Reveal>
          <p className="eyebrow">Our mission</p>
          <h2 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
            We&rsquo;re building a <span className="text-moss">smarter</span>, simpler, safer way to travel India.
          </h2>
          <p className="mt-5 max-w-md text-ink-soft">
            One place to discover a trip, book it with confidence, and find your way once you arrive. Local agencies, hotels and rental partners reach travellers directly.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/packages" className="btn-primary">Explore packages <ArrowRight size={16} /></Link>
            <Link href="/guide" className="btn-ghost">Traveller guide</Link>
          </div>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          {pillars.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.12}>
              <Link href={p.href} className="group relative block h-[300px] overflow-hidden rounded-3xl">
                <Image src={img(p.image, 700)} alt="" fill sizes="(max-width: 640px) 100vw, 30vw" className="object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                {p.tag && <span className="absolute right-4 top-4 rounded-full bg-lime px-3 py-1 text-[11px] font-bold text-ink">{p.tag}</span>}
                <div className="absolute inset-x-0 bottom-0 p-5 text-paper">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-paper/90 text-moss"><p.icon size={20} /></span>
                  <h3 className="mt-4 text-xl font-semibold">{p.title}</h3>
                  <p className="mt-2 text-sm text-paper/80">{p.text}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-lime">Open <ArrowRight size={14} className="transition group-hover:translate-x-1" /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

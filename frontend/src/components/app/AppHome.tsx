"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BedDouble, Bike, CalendarDays, Compass, MapPinned, Navigation, ShieldPlus, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { exploreUrl } from "@/lib/explore";
import { img } from "@/lib/format";
import { countdown, fromPackage, fromRental, fromStay, tabOf } from "@/lib/my-trips";
import { CITIES } from "@/lib/photos";
import type { Booking, RentalBooking, StayBooking } from "@/lib/types";
import { useAuth } from "../AuthProvider";
import { useApiData } from "../useApiData";
import { PlaceSearch } from "../explore/PlaceSearch";
import { SearchPill } from "../landing/SearchPill";
import { Cover } from "../trips/Cover";

const DO: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/explore", label: "Nearby", icon: MapPinned },
  { href: "/explore?show=food", label: "Food", icon: UtensilsCrossed },
  { href: "/stays", label: "Stays", icon: BedDouble },
  { href: "/rentals", label: "Rent a ride", icon: Bike },
  { href: "/packages", label: "Trips to book", icon: Compass },
  { href: "/guide", label: "Travel help", icon: ShieldPlus },
];

/** First screen of the phone app: what's next, and the shortest way to everything else. */
export function AppHome() {
  const { user } = useAuth();
  const router = useRouter();
  return (
    <div className="container pb-8 pt-24 lg:max-w-3xl lg:pt-32">
      <h1 className="text-4xl leading-tight">{user ? <>Hello, <em>{user.fullName.split(" ")[0]}</em></> : <>Welcome to <em>Travvy</em></>}</h1>
      <div className="mt-5 lg:hidden"><SearchPill /></div>

      {user ? <NextTrip /> : (
        <p className="mt-5 text-ink-soft"><Link href="/login?next=/app" className="font-semibold text-navy underline underline-offset-4">Sign in</Link> to see your next trip here.</p>
      )}

      <ul className="mt-6 grid grid-cols-3 gap-3">
        {DO.map(({ href, label, icon: Icon }) => (
          <li key={label}><Link href={href} className="card flex h-full min-h-24 flex-col items-center justify-center gap-2 p-3 text-center text-sm font-medium transition active:bg-mist"><Icon size={24} strokeWidth={1.6} aria-hidden /> {label}</Link></li>
        ))}
      </ul>

      <section className="mt-8 rounded-3xl bg-navy p-5 text-paper">
        <h2 className="flex items-center gap-2.5 text-2xl"><Navigation size={20} aria-hidden /> Take me there</h2>
        <p className="mt-1.5 text-sm text-paper/80">Street directions on a 3D map, with live guidance.</p>
        <PlaceSearch label="Where do you want to go?" value="" className="mt-4" inputClassName="input py-3 pl-10 text-ink"
          onPick={(o) => router.push(`/directions?to=${o.lat},${o.lng}&name=${encodeURIComponent(o.label)}`)} />
      </section>

      <section className="mt-8">
        <h2 className="text-2xl">Look around a city</h2>
        <ul className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2">
          {CITIES.map((c) => (
            <li key={c.name} className="shrink-0 snap-start scroll-ml-5">
              <Link href={exploreUrl(c)} className="relative block h-48 w-36 overflow-hidden rounded-3xl bg-navy text-paper">
                <Image src={img(c.photo, 400)} alt="" fill sizes="144px" className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/10 to-transparent" />
                <span className="absolute inset-x-3 bottom-3"><span className="block font-semibold leading-tight">{c.name}</span><span className="block text-xs text-paper/85">{c.country}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function NextTrip() {
  const packages = useApiData<Booking[]>("/bookings");
  const stays = useApiData<StayBooking[]>("/stays/bookings");
  const rentals = useApiData<RentalBooking[]>("/rentals/bookings");
  if (packages.error || stays.error || rentals.error) return <p className="mt-5 text-ink-soft">Your trips can&rsquo;t be loaded right now. <Link href="/trips" className="font-semibold text-navy underline underline-offset-4">Open My trips</Link></p>;
  if (!packages.data || !stays.data || !rentals.data) return <div className="mt-6 h-40 animate-pulse rounded-3xl bg-navy-wash" aria-hidden />;
  const next = [...packages.data.map(fromPackage), ...stays.data.map(fromStay), ...rentals.data.map(fromRental)]
    .filter((t) => tabOf(t) === "upcoming").sort((a, b) => a.day.localeCompare(b.day))[0];
  if (!next) return <p className="mt-5 text-ink-soft">Nothing booked yet. Your next trip will show here.</p>;
  return (
    <article className="card mt-6 overflow-hidden">
      <div className="relative h-36"><Cover src={next.image ?? (next.scene && img(next.scene, 800))} icon={next.icon} />
        <span className="absolute left-3 top-3 rounded-full bg-paper px-3 py-1.5 text-sm font-semibold">{countdown(next.day)}</span></div>
      <div className="p-4">
        <p className="text-sm text-ink-muted">Your next trip</p>
        <h2 className="mt-0.5 text-2xl leading-tight">{next.title}</h2>
        <p className="mt-1.5 flex items-center gap-2 text-sm"><CalendarDays size={15} className="shrink-0" aria-hidden /> {next.dates}</p>
        <Link prefetch={false} href={next.href} className="btn-primary mt-4 w-full">Open booking <ArrowRight size={16} /></Link>
      </div>
    </article>
  );
}

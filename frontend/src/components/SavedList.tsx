"use client";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { useSaved } from "@/lib/saved";
import { img } from "@/lib/format";
import { SaveButton } from "./SaveButton";

export function SavedList() {
  const items = useSaved();
  if (items.length === 0) return (
    <section className="container mt-10">
      <div className="card p-12 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-peach-wash"><Heart size={22} /></span>
        <h2 className="mt-5 text-2xl">Nothing saved yet</h2>
        <p className="mt-2 text-ink-muted">Tap the heart on any trip or stay to keep it here.</p>
        <Link href="/packages" className="btn-primary mt-6">Browse packages <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
  return (
    <section className="container mt-10">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <li key={i.key} className="group card relative overflow-hidden">
            <Link href={i.href} className="block">
              <span className="relative block aspect-[4/3] overflow-hidden bg-navy-wash">
                {/* partner photos can be on any host, so a plain img */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image && <img src={img(i.image, 700)} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                <span className="absolute left-4 top-4 rounded-full bg-paper px-3 py-1 text-xs font-semibold">{i.kind}</span>
              </span>
              <span className="block p-5"><strong className="block text-lg font-semibold">{i.title}</strong><span className="mt-1 block text-sm text-ink-muted">{i.sub}</span><span className="mt-3 block font-semibold">{i.price}</span></span>
            </Link>
            <SaveButton item={i} className="absolute right-4 top-4" />
          </li>
        ))}
      </ul>
    </section>
  );
}

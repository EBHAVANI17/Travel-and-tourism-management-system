"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import clsx from "clsx";
import { Logo } from "./Logo";
import { useAuth } from "./AuthProvider";

const links = [
  { href: "/packages", label: "Packages" },
  { href: "/explore", label: "Explore nearby" },
  { href: "/stays", label: "Stays" },
  { href: "/rentals", label: "Rentals" },
  { href: "/guide", label: "Travel guide" },
  // only on wide screens in the desktop bar (it is also in the footer and on the landing page)
  { href: "/#partners", label: "For partners", wide: true },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const signOut = async () => { await logout(); window.location.assign("/"); };

  return (
    <header className={clsx("fixed inset-x-0 top-0 z-50 transition-all", scrolled ? "bg-paper/85 py-2.5 shadow-[0_1px_0_#E6E4DA] backdrop-blur-lg" : "py-4")}>
      <div className="container flex items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className={clsx(
          "items-center gap-6 text-[15px] text-ink-soft lg:flex",
          open ? "absolute inset-x-4 top-[68px] flex flex-col items-stretch gap-1 rounded-3xl bg-paper p-4 shadow-lift" : "hidden",
        )}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={clsx("whitespace-nowrap rounded-xl px-2 py-2 transition hover:text-moss lg:p-0", pathname === l.href && "text-ink font-semibold", "wide" in l && "lg:hidden xl:block")}>{l.label}</Link>
          ))}
          <div className="flex flex-col gap-2 lg:hidden">
            {user ? <>
              {user.role === "ADMIN" && <Link prefetch={false} href="/admin" className="px-2 py-2">Admin</Link>}
              {(user.role === "AGENCY" || user.role === "ADMIN") && <Link prefetch={false} href="/partner" className="px-2 py-2">Partner console</Link>}
              {(user.role === "RENTAL" || user.role === "ADMIN") && <Link prefetch={false} href="/rental-partner" className="px-2 py-2">Rental console</Link>}
              {(user.role === "HOTEL" || user.role === "ADMIN") && <Link prefetch={false} href="/hotel-partner" className="px-2 py-2">Hotel console</Link>}
              <Link prefetch={false} href="/trips" className="px-2 py-2">My trips</Link>
              <Link prefetch={false} href="/account" className="px-2 py-2">Account</Link>
              <button onClick={signOut} className="btn-ghost">Sign out</button>
            </> : <>
              <Link href="/login" className="btn-ghost">Sign in</Link>
              <Link href="/register" className="btn-lime">Start planning</Link>
            </>}
          </div>
        </nav>
        <div className="hidden items-center gap-4 whitespace-nowrap lg:flex">
          {user ? <>
            {user.role === "ADMIN" && <Link prefetch={false} href="/admin" className="text-[15px] text-ink-soft hover:text-moss">Admin</Link>}
            {user.role === "AGENCY" && <Link prefetch={false} href="/partner" className="text-[15px] text-ink-soft hover:text-moss">Partner console</Link>}
            {user.role === "RENTAL" && <Link prefetch={false} href="/rental-partner" className="text-[15px] text-ink-soft hover:text-moss">Rental console</Link>}
            {user.role === "HOTEL" && <Link prefetch={false} href="/hotel-partner" className="text-[15px] text-ink-soft hover:text-moss">Hotel console</Link>}
            <Link prefetch={false} href="/trips" className="text-[15px] text-ink-soft hover:text-moss">My trips</Link>
            <div className="flex items-center rounded-full border border-line bg-paper py-1 pl-1 pr-1">
              <Link prefetch={false} href="/account" aria-label="Your account" title="Your account"
                className="grid h-8 w-8 place-items-center rounded-full bg-moss text-xs font-bold text-paper transition hover:bg-ink">{user.fullName[0]?.toUpperCase()}</Link>
              <button onClick={signOut} className="rounded-full px-3 py-1.5 text-[15px] text-ink-soft transition hover:text-moss">Sign out</button>
            </div>
          </> : <>
            <Link href="/login" className="text-[15px] text-ink-soft hover:text-moss">Sign in</Link>
            <Link href="/register" className="btn-lime">Start planning</Link>
          </>}
        </div>
        <button className="grid h-11 w-11 place-items-center rounded-full border border-line bg-paper lg:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, MessageCircle, X } from "lucide-react";
import clsx from "clsx";
import { Logo } from "./Logo";
import { CurrencyPicker } from "./Currency";
import { useAuth } from "./AuthProvider";
import { useUnread } from "./agency/useUnread";

const links = [
  { href: "/packages", label: "Packages" },
  { href: "/agencies", label: "Agencies" },
  { href: "/explore", label: "Nearby" },
  { href: "/stays", label: "Stays" },
  { href: "/rentals", label: "Rentals" },
  // only in the phone menu (both are in the footer too)
  { href: "/guide", label: "Travel guide", small: true },
  { href: "/#partners", label: "For partners", small: true, web: true },
];

export function Navbar() {
  const { user, signedOut, logout } = useAuth();
  const unread = useUnread();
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
    <header className={clsx("fixed inset-x-0 top-0 z-50 transition-all", scrolled || open ? "bg-paper py-2.5 shadow-soft" : "py-4", "app:pt-[calc(10px+env(safe-area-inset-top))]")}>
      <div className="container flex items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className={clsx(
          "items-center text-[15px] font-medium text-ink lg:flex lg:gap-8",
          open ? "absolute inset-x-4 top-full mt-1 max-h-[calc(100dvh-160px)] overflow-y-auto flex flex-col items-stretch gap-1 rounded-3xl bg-paper p-4 shadow-lift" : "hidden",
        )}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={clsx("whitespace-nowrap rounded-xl px-2 py-2 transition underline-offset-8 hover:underline lg:p-0", pathname === l.href && "underline decoration-orange decoration-2 underline-offset-8", "small" in l && "lg:hidden", "web" in l && "app:hidden")}>{l.label}</Link>
          ))}
          <div className="flex flex-col gap-2 lg:hidden">
            <Link href="/saved" className="px-2 py-2.5">Saved</Link>
            <CurrencyPicker className="self-start !px-2" />
            {user ? <>
              {user.role === "ADMIN" && <Link prefetch={false} href="/admin" className="px-2 py-2.5">Admin</Link>}
              {(user.role === "AGENCY" || user.role === "ADMIN") && <Link prefetch={false} href="/partner" className="px-2 py-2.5">Partner console</Link>}
              {(user.role === "RENTAL" || user.role === "ADMIN") && <Link prefetch={false} href="/rental-partner" className="px-2 py-2.5">Rental console</Link>}
              {(user.role === "HOTEL" || user.role === "ADMIN") && <Link prefetch={false} href="/hotel-partner" className="px-2 py-2.5">Hotel console</Link>}
              {["AGENCY", "RENTAL", "HOTEL"].includes(user.role) && <Link prefetch={false} href="/payouts" className="px-2 py-2.5">Payouts</Link>}
              <Link prefetch={false} href="/trips" className="px-2 py-2.5">My trips</Link>
              <Link prefetch={false} href="/account" className="px-2 py-2.5">Account</Link>
              <button onClick={signOut} className="btn-ghost">Sign out</button>
            </> : <>
              <Link href="/login" className="btn-ghost">Sign in</Link>
              <Link href="/packages" className="btn-primary">Plan a trip</Link>
            </>}
          </div>
        </nav>
        <div className="hidden items-center gap-4 whitespace-nowrap lg:flex">
          <CurrencyPicker className="-mr-3" />
          <Link href="/saved" aria-label="Saved trips and stays" title="Saved" className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-navy-wash"><Heart size={19} strokeWidth={1.7} /></Link>
          {user && <MessagesLink unread={unread} />}
          {user ? <>
            {user.role === "ADMIN" && <Link prefetch={false} href="/admin" className="text-[15px] font-medium text-ink underline-offset-8 hover:underline">Admin</Link>}
            {user.role === "AGENCY" && <Link prefetch={false} href="/partner" className="text-[15px] font-medium text-ink underline-offset-8 hover:underline">Partner console</Link>}
            {user.role === "RENTAL" && <Link prefetch={false} href="/rental-partner" className="text-[15px] font-medium text-ink underline-offset-8 hover:underline">Rental console</Link>}
            {user.role === "HOTEL" && <Link prefetch={false} href="/hotel-partner" className="text-[15px] font-medium text-ink underline-offset-8 hover:underline">Hotel console</Link>}
            <Link prefetch={false} href="/trips" className="text-[15px] font-medium text-ink underline-offset-8 hover:underline">My trips</Link>
            <div className="flex items-center rounded-full border border-line bg-paper py-1 pl-1 pr-1">
              <Link prefetch={false} href="/account" aria-label="Your account" title="Your account"
                className="grid h-8 w-8 place-items-center rounded-full bg-navy text-xs font-bold text-paper transition hover:bg-ink">{user.fullName[0]?.toUpperCase()}</Link>
              <button onClick={signOut} className="rounded-full px-3 py-1.5 text-[15px] text-ink-soft transition hover:text-navy">Sign out</button>
            </div>
          </> : <>
            <Link href="/login" className="text-[15px] font-medium text-ink underline-offset-8 hover:underline">Sign in</Link>
            <Link href="/packages" className="btn-primary">Plan a trip</Link>
          </>}
        </div>
        <div className="flex items-center gap-2 lg:hidden">
        {user && <MessagesLink unread={unread} />}
        <button className={clsx("grid h-11 w-11 place-items-center rounded-full border border-line bg-paper lg:hidden", signedOut && "app:hidden")} aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        </div>
      </div>
    </header>
  );
}

function MessagesLink({ unread }: { unread: number }) {
  return (
    <Link prefetch={false} href="/messages" aria-label={unread ? `Messages, ${unread} unread` : "Messages"} title="Messages" className="relative grid h-11 w-11 place-items-center rounded-full transition hover:bg-navy-wash lg:h-10 lg:w-10">
      <MessageCircle size={20} strokeWidth={1.7} aria-hidden />
      {unread > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 text-[11px] font-bold text-ink">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}

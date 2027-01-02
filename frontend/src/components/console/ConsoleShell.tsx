"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, BedDouble, Bike, CircleUser, Compass, LayoutDashboard, LogOut, Wallet, type LucideIcon } from "lucide-react";
import clsx from "clsx";
import { useAuth } from "../AuthProvider";
import { Logo } from "../Logo";

type Item = [href: string, label: string, icon: LucideIcon];
const PAYOUTS: Item = ["/payouts", "Payouts", Wallet];
const NAV: Record<string, Item[]> = {
  AGENCY: [["/partner", "Partner console", LayoutDashboard], PAYOUTS],
  HOTEL: [["/hotel-partner", "Hotel console", LayoutDashboard], PAYOUTS],
  RENTAL: [["/rental-partner", "Rental console", LayoutDashboard], PAYOUTS],
  ADMIN: [["/admin", "Admin", LayoutDashboard], ["/partner", "Trips", Compass], ["/hotel-partner", "Stays", BedDouble], ["/rental-partner", "Rentals", Bike]],
};

/** The frame around every business page: a sidebar on wide screens. Phones keep the site's own menu. Travellers who open one see the plain page. */
export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const path = usePathname();
  if (!loading && !(user && NAV[user.role])) return <>{children}</>;
  const link = "flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-[15px] font-medium transition";
  return (
    <div data-console className="lg:grid lg:min-h-screen lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-8 overflow-y-auto bg-navy p-5 text-paper lg:flex">
        <div className="pl-1 pt-1"><Logo light className="h-16" /></div>
        {user && <>
          <nav aria-label="Console">
            <ul className="grid gap-1">
              {NAV[user.role].map(([href, label, Icon]) => {
                const on = path === href || path.startsWith(`${href}/`);
                return <li key={href}><Link prefetch={false} href={href} aria-current={on ? "page" : undefined} className={clsx(link, on ? "bg-paper/10 text-paper" : "text-paper/75 hover:bg-paper/5 hover:text-paper")}>
                  <Icon size={18} strokeWidth={1.7} className={on ? "text-orange" : ""} aria-hidden /> {label}</Link></li>;
              })}
            </ul>
          </nav>
          <div className="mt-auto grid gap-1 border-t border-paper/15 pt-4">
            <p className="truncate px-3.5 pb-1 text-sm text-paper/75">{user.companyName ?? user.fullName}</p>
            <Link href="/" className={clsx(link, "text-paper/75 hover:bg-paper/5 hover:text-paper")}><ArrowUpRight size={18} strokeWidth={1.7} aria-hidden /> View site</Link>
            <Link prefetch={false} href="/account" className={clsx(link, "text-paper/75 hover:bg-paper/5 hover:text-paper")}><CircleUser size={18} strokeWidth={1.7} aria-hidden /> Account</Link>
            <button onClick={async () => { await logout(); window.location.assign("/"); }} className={clsx(link, "text-paper/75 hover:bg-paper/5 hover:text-paper")}><LogOut size={18} strokeWidth={1.7} aria-hidden /> Sign out</button>
          </div>
        </>}
      </aside>
      <div className="min-w-0 lg:pb-16">{children}</div>
    </div>
  );
}

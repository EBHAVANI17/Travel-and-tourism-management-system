"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import clsx from "clsx";
import { useAuth } from "../AuthProvider";
import { CircleUser, Heart, Home, Luggage, MapPinned, type LucideIcon } from "lucide-react";

declare global {
  /** What the Android app offers the page; see mobile/android/.../MainActivity.java. */
  interface Window { TravvyAndroid?: { keepAwake: (on: boolean) => void } }
}

/** Marks the page before it is painted when it runs in the phone app or as an installed web app. */
const SCRIPT = `(function(){var d=document.documentElement;
if(/TravvyApp\\//.test(navigator.userAgent)||navigator.standalone===true||matchMedia("(display-mode: standalone)").matches){d.dataset.app="1";
if(location.pathname==="/"&&innerWidth<1024)location.replace("/app")}})()`;

export const AppScript = () => <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;

const TABS: { href: string; label: string; icon: LucideIcon; also?: string[] }[] = [
  { href: "/app", label: "Home", icon: Home },
  { href: "/explore", label: "Nearby", icon: MapPinned, also: ["/directions"] },
  { href: "/trips", label: "Trips", icon: Luggage, also: ["/stays/bookings", "/rentals/bookings"] },
  { href: "/saved", label: "Saved", icon: Heart },
  { href: "/account", label: "Account", icon: CircleUser, also: ["/payouts"] },
];

/** The app is for signed-in people; these pages are open to anyone. Keep in step with middleware.ts. */
const OPEN = ["/login", "/register", "/privacy", "/terms", "/refunds", "/contact"];

/** The app's own navigation. Hidden in an ordinary browser tab, and until someone has signed in. */
export function TabBar() {
  const path = usePathname();
  const router = useRouter();
  const { signedOut } = useAuth();
  useEffect(() => { // links to the home page open the app's home instead
    if (path === "/" && document.documentElement.dataset.app && window.innerWidth < 1024) router.replace("/app");
  }, [path, router]);
  useEffect(() => { // a session that has run out, or an installed web app
    if (signedOut && !OPEN.includes(path) && document.documentElement.dataset.app && window.innerWidth < 1024)
      window.location.replace(`/login?next=${encodeURIComponent(path === "/" ? "/app" : path + window.location.search)}`);
  }, [signedOut, path]);
  if (signedOut || path === "/login" || path === "/register") return null;
  return (
    <nav aria-label="App" className="no-print fixed inset-x-0 bottom-0 z-40 hidden border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] app:block">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {TABS.map(({ href, label, icon: Icon, also = [] }) => {
          const on = [href, ...also].some((p) => path === p || path.startsWith(`${p}/`));
          return (
            <li key={href}>
              <Link prefetch={false} href={href} aria-current={on ? "page" : undefined}
                className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-xs", on ? "font-semibold text-ink" : "text-ink-muted")}>
                <span className={clsx("grid h-7 w-12 place-items-center rounded-full transition", on && "bg-peach")}><Icon size={20} strokeWidth={on ? 2 : 1.6} aria-hidden /></span>{label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

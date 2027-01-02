import { NextResponse, type NextRequest } from "next/server";

/** Pages that are private in any browser. The API enforces access too; this only makes the redirect fast. */
const PRIVATE = ["/app", "/messages", "/trips", "/partner", "/admin", "/rental-partner", "/rentals/bookings", "/hotel-partner", "/stays/bookings", "/account", "/payouts"];
/** What the phone app shows to someone who isn't signed in. */
const APP_OPEN = ["/login", "/register", "/privacy", "/terms", "/refunds", "/contact"];

const under = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

/** No session cookie: private pages, and in the phone app every page but a few, lead to sign-in. */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (req.cookies.has("travvy_session")) return NextResponse.next();
  const inApp = /TravvyApp\//.test(req.headers.get("user-agent") ?? "");
  if (!under(pathname, PRIVATE) && !(inApp && !under(pathname, APP_OPEN))) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname === "/" ? "/app" : pathname + search)}`;
  return NextResponse.redirect(url);
}

// pages only: not the API, build files, or anything with a file extension
export const config = { matcher: ["/((?!api/|_next/|.*\\.).*)"] };

import { NextResponse, type NextRequest } from "next/server";

/** Fast redirect to sign-in for private pages when there is no session cookie (the API still enforces access). */
export function middleware(req: NextRequest) {
  if (!req.cookies.has("travvy_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/trips/:path*", "/partner/:path*", "/admin/:path*", "/rental-partner/:path*", "/rentals/bookings/:path*", "/hotel-partner/:path*", "/stays/bookings/:path*", "/account/:path*", "/payouts/:path*"] };

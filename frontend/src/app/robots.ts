import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (SITE.test) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/trips", "/account", "/admin", "/partner", "/rental-partner", "/hotel-partner", "/payouts", "/directions", "/app", "/stays/bookings/", "/rentals/bookings/", "/login", "/register"],
    }],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}

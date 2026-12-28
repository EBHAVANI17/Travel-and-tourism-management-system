import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/trips", "/account", "/admin", "/partner", "/rental-partner", "/hotel-partner", "/stays/bookings/", "/rentals/bookings/", "/login", "/register"],
    }],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}

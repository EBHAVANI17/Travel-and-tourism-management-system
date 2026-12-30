/** @type {import('next').NextConfig} */
const API_URL = process.env.API_URL || "http://localhost:8081";

// Content-Security-Policy. Next.js needs inline scripts for hydration; everything else is locked down to
// this site plus Razorpay Checkout. Images may come from any HTTPS host (photos, map tiles).
const dev = process.env.NODE_ENV !== "production";
// the 3D map loads its style, tiles and terrain heights from these (see src/lib/map.ts)
const origin = (u) => new URL(u.replace(/[{}]/g, "")).origin;
const MAP_HOSTS = [...new Set([
  origin(process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org"),
  ...(process.env.NEXT_PUBLIC_MAP_HOSTS || "").split(/\s+/).filter(Boolean), // for a style whose tiles are on other hosts
  ...(process.env.NEXT_PUBLIC_TERRAIN_URL === "off" ? [] : [origin(process.env.NEXT_PUBLIC_TERRAIN_URL || "https://s3.amazonaws.com")]),
])].join(" ");
// Google's 3D map: only allowed when a key is set (see src/components/directions/Google3D.tsx)
const google = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
const G = (hosts) => (google ? ` ${hosts}` : "");
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${G("https://maps.googleapis.com https://maps.gstatic.com 'wasm-unsafe-eval' blob:")}${dev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline'${G("https://fonts.googleapis.com")}`,
  "img-src 'self' data: blob: https:",
  `font-src 'self' data:${G("https://fonts.gstatic.com")}`,
  `connect-src 'self' https://*.razorpay.com ${MAP_HOSTS}${G("https://*.googleapis.com https://*.gstatic.com https://*.google.com data: blob:")}${dev ? " ws:" : ""}`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  `worker-src 'self'${G("blob:")}`,
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
    ],
  },
  // The browser only ever talks to this origin; /api is proxied to the Spring Boot API,
  // so the session cookie stays first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "Content-Security-Policy", value: CSP },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      // the service worker must never be served stale, or users keep an old version
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
};

export default nextConfig;

import { ImageResponse } from "next/og";

export const alt = "Travvy: plan, book and explore the world";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when a Travvy link is shared on WhatsApp, X, LinkedIn and others. */
export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#03233A", color: "#FFFFFF", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#031929" /><circle cx="27.5" cy="13" r="4.5" fill="#FC7515" /><path d="M6 30 L15.5 17 L21.5 24.5 L25.5 19.5 L34 30Z" fill="#78C6F3" /><path d="M8 33.5 Q20 28.5 32 33.5" stroke="#FFFFFF" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>
          <span style={{ fontSize: 48, fontWeight: 700 }}>Travvy</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <span style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>Plan, book and explore the world</span>
          <span style={{ fontSize: 34, color: "#FC7515" }}>Verified trips · stays · rentals · local guidance near you</span>
        </div>
      </div>
    ),
    size,
  );
}

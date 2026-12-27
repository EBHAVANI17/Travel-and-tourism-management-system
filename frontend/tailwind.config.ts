import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1240px" } },
    extend: {
      colors: {
        cream: "#F3F2EC",
        paper: "#FBFAF6",
        line: "#E6E4DA",
        ink: { DEFAULT: "#1C2A20", soft: "#4A5547", muted: "#727C6E" },
        moss: { DEFAULT: "#4E6B35", dark: "#3B5428", light: "#9CC36A", wash: "#EEF3E4" },
        lime: { DEFAULT: "#D7EC7A", dark: "#C4DC5A", wash: "#F2F8D5" },
        sun: "#F0B44C",
        danger: "#C2453B",
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        soft: "0 1px 2px rgba(28,42,32,.04), 0 8px 24px rgba(28,42,32,.06)",
        lift: "0 24px 60px -12px rgba(28,42,32,.25)",
      },
      keyframes: {
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        marquee: { to: { transform: "translateX(-50%)" } },
        zoom: { from: { transform: "scale(1)" }, to: { transform: "scale(1.08)" } },
      },
      animation: {
        bob: "bob 6s ease-in-out infinite",
        marquee: "marquee 40s linear infinite",
        zoom: "zoom 24s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
};
export default config;

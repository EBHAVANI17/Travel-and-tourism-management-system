import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1240px" } },
    extend: {
      colors: {
        cream: "#FBF8F9", // page
        paper: "#FFFFFF", // cards, and text on navy
        mist: "#F2F6F9", // quiet fills inside white cards
        line: "#E7EDF3",
        ink: { DEFAULT: "#03233A", soft: "#4A5663", muted: "#5F6B78" },
        navy: { DEFAULT: "#03233A", dark: "#031929", light: "#78C6F3", wash: "#EAF6FA" },
        // orange: search button, prices on dark areas and active states only; always navy text on top of it
        orange: { DEFAULT: "#FC7515", dark: "#E9660A" },
        peach: { DEFAULT: "#F8D6C8", dark: "#F3C3B0", wash: "#FDF1EB" },
        sun: "#F5A623",
        danger: "#C2453B",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      borderRadius: { "3xl": "1.25rem", "4xl": "2rem" },
      boxShadow: {
        soft: "0 1px 2px rgba(3,35,58,.04), 0 6px 20px rgba(3,35,58,.05)",
        lift: "0 12px 32px rgba(3,35,58,.12)",
      },
      keyframes: {
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        marquee: { to: { transform: "translateX(-50%)" } },
        zoom: { from: { transform: "scale(1)" }, to: { transform: "scale(1.08)" } },
      },
      animation: {
        bob: "bob 6s ease-in-out infinite",
        marquee: "marquee 60s linear infinite",
        "marquee-back": "marquee 70s linear infinite reverse",
        zoom: "zoom 24s ease-in-out infinite alternate",
      },
    },
  },
  // `app:` applies inside the phone app and the installed web app (see components/app/AppMode.tsx), below the desktop width
  // `console:` applies inside the business pages' sidebar frame (components/console/ConsoleShell.tsx)
  plugins: [plugin(({ addVariant }) => {
    addVariant("app", "@media (max-width: 1023px) { html[data-app] & }");
    addVariant("console", "@media (min-width: 1024px) { [data-console] & }");
  })],
};
export default config;

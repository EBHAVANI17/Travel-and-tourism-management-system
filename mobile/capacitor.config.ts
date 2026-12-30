import type { CapacitorConfig } from "@capacitor/cli";
import { siteUrl } from "./site.mjs";

const config: CapacitorConfig = {
  // the id can never change once the app is in a store
  appId: "com.travvy.app",
  appName: "Travvy",
  webDir: "www",
  backgroundColor: "#FBF8F9",
  // the site shows its app layout (tab bar, no footer) when it sees this
  appendUserAgent: "TravvyApp/1.0",
  // www/index.html opens the site; every other host opens in the phone's browser
  server: { allowNavigation: [new URL(siteUrl).hostname], errorPath: "offline.html" },
  // dark status bar icons: the site is light
  plugins: { SystemBars: { style: "LIGHT", initialViewportFitValueHint: "cover" } },
};
export default config;

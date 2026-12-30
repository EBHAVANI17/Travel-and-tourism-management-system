import type { Metadata, Viewport } from "next";
import { Inter, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CurrencyProvider } from "@/components/Currency";
import { CursorArc } from "@/components/CursorArc";
import { AppScript, TabBar } from "@/components/app/AppMode";
import { ServiceWorker } from "@/components/ServiceWorker";
import { TestSiteNotice } from "@/components/TestSiteNotice";
import { SITE } from "@/lib/site";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = DM_Serif_Display({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display", display: "swap" });

const description = "Discover verified tour packages, hotels, homestays and vehicle rentals around the world, compare honest all-in prices, book in minutes and travel with local guidance.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Travvy · Plan, book and explore the world", template: "%s · Travvy" },
  description,
  ...(SITE.test && { robots: { index: false, follow: false } }),
  applicationName: "Travvy",
  appleWebApp: { capable: true, title: "Travvy", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: { type: "website", siteName: "Travvy", locale: "en_IN", title: "Travvy · Plan, book and explore the world", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#03233A", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <body className="font-sans app:pb-[calc(64px+env(safe-area-inset-bottom))]">
        <AppScript />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>
        <AuthProvider>
          <CurrencyProvider>
            <Navbar />
            <main id="main">{children}</main>
            <Footer />
            <TabBar />
          </CurrencyProvider>
        </AuthProvider>
        {SITE.test && <TestSiteNotice />}
        <CursorArc />
        <ServiceWorker />
      </body>
    </html>
  );
}

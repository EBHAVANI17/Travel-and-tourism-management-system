import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SITE } from "@/lib/site";

const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

const description = "Discover verified tour packages, hotels, homestays and vehicle rentals across India, compare honest all-in prices, book in minutes and travel with local guidance.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Travvy · Plan, book and explore India", template: "%s · Travvy" },
  description,
  applicationName: "Travvy",
  appleWebApp: { capable: true, title: "Travvy", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: { type: "website", siteName: "Travvy", locale: "en_IN", title: "Travvy · Plan, book and explore India", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#3B5428" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body className="font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>
        <AuthProvider>
          <Navbar />
          <main id="main">{children}</main>
          <Footer />
        </AuthProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}

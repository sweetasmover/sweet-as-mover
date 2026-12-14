import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DEMO_MODE } from "@/lib/settings";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Sweet as Mover | Christchurch movers", template: "%s | Sweet as Mover" },
  description: "Book a Christchurch move online. Fixed price, hourly truck and movers, or helpers only.",
  robots: DEMO_MODE ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { themeColor: "#0b74b8" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NZ" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
          Skip to content
        </a>
        {DEMO_MODE && (
          <div className="bg-brand-yellow px-4 py-2 text-center text-sm font-medium text-brand-ink">
            Preview site. Prices are examples and bookings are not live yet.
          </div>
        )}
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

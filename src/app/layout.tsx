import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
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
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

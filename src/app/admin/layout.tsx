import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "SAM Office", template: "%s | SAM Office" },
  manifest: "/admin.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "SAM Office", statusBarStyle: "default" },
  icons: { icon: "/icons/office-favicon.png", apple: "/icons/office-apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b74b8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-full flex-1 flex-col bg-neutral-50">{children}</div>;
}

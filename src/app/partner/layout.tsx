import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Moving Partner portal", template: "%s | Moving Partner" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0b74b8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function PartnerRoot({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-full flex-1 flex-col bg-neutral-50">{children}</div>;
}

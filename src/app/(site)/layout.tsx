import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LIVE_BOOKINGS } from "@/lib/supabase/env";
import { getSite } from "@/lib/getSite";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      {!LIVE_BOOKINGS && (
        <div className="bg-brand-yellow px-4 py-2 text-center text-sm font-medium text-brand-ink">
          Preview site. Prices are examples and bookings are not live yet.
        </div>
      )}
      {site.announcement && (
        <div className="bg-brand-orange px-4 py-2 text-center text-sm font-semibold text-brand-ink">{site.announcement}</div>
      )}
      <SiteHeader />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}

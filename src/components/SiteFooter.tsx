import Link from "next/link";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export async function SiteFooter() {
  const site = await getSite();
  return (
    <footer className="mt-16 bg-brand-ink text-neutral-200">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="text-lg font-extrabold text-white">Sweet as Mover</p>
          <p className="mt-2 text-sm">{site.footerTagline}</p>
        </div>
        <div>
          <p className="font-semibold text-white">Contact</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><a href={phoneHref(site.phone)} className="underline">{site.phone}</a></li>
            <li><a href={`mailto:${site.email}`} className="underline">{site.email}</a></li>
            <li>{site.address}</li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Bookings</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link href="/about" className="underline">About us</Link></li>
            <li><Link href="/manage-booking" className="underline">Manage my booking</Link></li>
            <li><Link href="/reviews" className="underline">Customer reviews</Link></li>
            <li><Link href="/become-a-partner" className="underline">Become a Moving Partner</Link></li>
            <li><Link href="/terms" className="underline">Terms and conditions</Link></li>
            <li><Link href="/privacy" className="underline">Privacy</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-neutral-800 py-4 text-center text-xs text-neutral-400">
        © Sweet as Mover
      </p>
    </footer>
  );
}

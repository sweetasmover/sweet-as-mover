import Link from "next/link";
import { contact } from "@/lib/settings";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-brand-ink text-neutral-200">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="text-lg font-extrabold text-white">Sweet as Mover</p>
          <p className="mt-2 text-sm">Friendly Christchurch movers. Truck and movers included.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Contact</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><a href={contact.phoneHref} className="underline">{contact.phoneDisplay}</a></li>
            <li><a href={`mailto:${contact.email}`} className="underline">{contact.email}</a></li>
            <li>{contact.address}</li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Bookings</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link href="/manage-booking" className="underline">Manage my booking</Link></li>
            <li><Link href="/enquiry" className="underline">Other enquiries</Link></li>
            <li><span>Terms and privacy (coming soon)</span></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-neutral-800 py-4 text-center text-xs text-neutral-400">
        © Sweet as Mover
      </p>
    </footer>
  );
}

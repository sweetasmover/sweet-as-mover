import Link from "next/link";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { signOut } from "./actions";

async function StaffBar() {
  const me = await requireOffice();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span>{me.name} ({me.role})</span>
      <form action={signOut}><button className="underline">Sign out</button></form>
    </div>
  );
}

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <nav aria-label="Admin" className="flex flex-wrap gap-4 font-semibold">
          <Link href="/admin" className="hover:text-brand-blue">Enquiries and bookings</Link>
          <Link href="/admin/pricing" className="hover:text-brand-blue">Pricing</Link>
          <Link href="/admin/calendar" className="hover:text-brand-blue">Calendar</Link>
          <Link href="/admin/team" className="hover:text-brand-blue">Staff and trucks</Link>
        </nav>
        <Suspense fallback={<span className="text-sm">…</span>}><StaffBar /></Suspense>
      </div>
      {children}
    </div>
  );
}

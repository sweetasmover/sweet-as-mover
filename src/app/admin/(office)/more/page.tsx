import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, CalendarCheck, ChevronRight, DollarSign, Inbox, Star, ExternalLink, FileText, Globe, Handshake, KeyRound, LogOut, Receipt, SlidersHorizontal, Users } from "lucide-react";
import { Card, PageHeader } from "@/components/admin/ui";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "More", robots: { index: false } };
const row = "flex items-center gap-3 px-4 py-3.5 text-slate-900 hover:bg-slate-50";

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <Card pad={false}>
        <ul className="divide-y divide-slate-100">
          <li><Link href="/admin/messages" className={row}><Inbox aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Messages</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/partners" className={row}><Handshake aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Moving Partners</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/calendar/google" className={row}><CalendarCheck aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Google Calendar</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/xero" className={row}><Receipt aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Xero invoicing</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/reminders" className={row}><BellRing aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Payment reminders</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/team" className={row}><Users aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Team and trucks</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/reviews" className={row}><Star aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Customer reviews</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><a href="/" target="_blank" rel="noreferrer" className={row}><ExternalLink aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">View website</span></a></li>
          <li><Link href="/admin/set-password" className={row}><KeyRound aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Change password</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><form action={signOut}><button className={`${row} w-full text-left text-red-700`}><LogOut aria-hidden className="h-5 w-5" />Sign out</button></form></li>
        </ul>
      </Card>
      <h2 className="mb-2 mt-6 text-sm font-semibold text-slate-600">Settings</h2>
      <Card pad={false}>
        <ul className="divide-y divide-slate-100">
          <li><Link href="/admin/settings/quote-templates" className={row}><FileText aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Quotation Templates</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/settings/quotations" className={row}><SlidersHorizontal aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Quotation Settings</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/pricing" className={row}><DollarSign aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Pricing and rates</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
          <li><Link href="/admin/website" className={row}><Globe aria-hidden className="h-5 w-5 text-slate-400" /><span className="flex-1">Website settings</span><ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>
        </ul>
      </Card>
    </>
  );
}

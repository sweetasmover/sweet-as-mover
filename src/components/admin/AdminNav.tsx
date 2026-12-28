"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { use } from "react";
import { BellRing, CalendarDays, ClipboardList, DollarSign, FileText, Globe, Handshake, Inbox, LayoutDashboard, Menu, SlidersHorizontal, Star, Truck, Users } from "lucide-react";

export const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/admin/messages", label: "Messages", icon: Inbox },
  { href: "/admin/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/admin/dispatch", label: "Dispatch", icon: Truck },
  { href: "/admin/partners", label: "Moving Partners", short: "Partners", icon: Handshake },
  { href: "/admin/reminders", label: "Payment reminders", short: "Reminders", icon: BellRing },
  { href: "/admin/team", label: "Team & trucks", short: "Team", icon: Users },
  { href: "/admin/pricing", label: "Pricing", icon: DollarSign },
  { href: "/admin/settings/quote-templates", label: "Quotation Templates", icon: FileText },
  { href: "/admin/settings/quotations", label: "Quotation Settings", icon: SlidersHorizontal },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/website", label: "Website", icon: Globe },
];

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));
}

export function SideNav({ badges: p }: { badges?: Promise<Record<string, number>> }) {
  const badges = p ? use(p) : {};
  const active = useActive();
  return (
    <nav aria-label="Dashboard" className="space-y-1">
      {navItems.map(({ href, label, icon: Icon }) => {
        const on = active(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${on ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
            <Icon aria-hidden className={`h-5 w-5 ${on ? "text-brand-yellow" : "text-slate-400 group-hover:text-slate-200"}`} />
            <span className="flex-1">{label}</span>
            {!!badges[href] && <span className="rounded-full bg-brand-orange px-2 py-0.5 text-xs font-bold text-brand-ink">{badges[href]}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ badges: p }: { badges?: Promise<Record<string, number>> }) {
  const badges = p ? use(p) : {};
  const active = useActive();
  const tabs = [...navItems.filter((n) => ["/admin", "/admin/bookings", "/admin/calendar", "/admin/dispatch"].includes(n.href)), { href: "/admin/more", label: "More", short: "More", icon: Menu }];
  const moreBadge = (badges["/admin/partners"] ?? 0) + (badges["/admin/messages"] ?? 0) + (badges["/admin/reminders"] ?? 0);
  const moreActive = ["/admin/reminders", "/admin/reviews", "/admin/messages", "/admin/partners", "/admin/team", "/admin/pricing", "/admin/settings", "/admin/website", "/admin/more", "/admin/set-password"].some((h) => active(h));
  return (
    <nav aria-label="Dashboard" className="grid grid-cols-5">
      {tabs.map(({ href, label, short, icon: Icon }) => {
        const on = href === "/admin/more" ? moreActive : active(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? "text-brand-blue" : "text-slate-500"}`}>
            <Icon aria-hidden className="h-5 w-5" />{short ?? label}
            {!!(href === "/admin/more" ? moreBadge : badges[href]) && <span className="absolute right-[22%] top-1 h-2 w-2 rounded-full bg-brand-orange" aria-label={`${href === "/admin/more" ? moreBadge : badges[href]} need attention`} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Shown for a split second while the current page and badges load. */
export function SideNavStatic() {
  return (
    <nav aria-label="Dashboard" className="space-y-1">
      {navItems.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300"><Icon aria-hidden className="h-5 w-5 text-slate-400" />{label}</Link>
      ))}
    </nav>
  );
}
export function BottomNavStatic() {
  const tabs = [...navItems.filter((n) => ["/admin", "/admin/bookings", "/admin/calendar", "/admin/dispatch"].includes(n.href)), { href: "/admin/more", label: "More", short: "More", icon: Menu }];
  return (
    <nav aria-label="Dashboard" className="grid grid-cols-5">
      {tabs.map(({ href, label, short, icon: Icon }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-slate-500"><Icon aria-hidden className="h-5 w-5" />{short ?? label}</Link>
      ))}
    </nav>
  );
}

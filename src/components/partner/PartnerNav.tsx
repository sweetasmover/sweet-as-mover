"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Home, Search, UserRound, Wallet } from "lucide-react";

export const partnerNav = [
  { href: "/partner/dashboard", label: "Home", icon: Home },
  { href: "/partner/jobs", label: "Find jobs", icon: Search },
  { href: "/partner/my-jobs", label: "My jobs", icon: Briefcase },
  { href: "/partner/earnings", label: "Earnings", icon: Wallet },
  { href: "/partner/account", label: "Account", icon: UserRound },
];

function Tabs({ path, variant }: { path: string | null; variant: "top" | "bottom" }) {
  const on = (href: string) => path === href || !!path?.startsWith(`${href}/`);
  if (variant === "top") {
    return (
      <nav aria-label="Partner portal" className="flex gap-1">
        {partnerNav.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={on(href) ? "page" : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${on(href) ? "bg-white/15 text-white" : "text-blue-100 hover:bg-white/10 hover:text-white"}`}>
            <Icon aria-hidden className="h-4 w-4" />{label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Partner portal" className="grid grid-cols-5">
      {partnerNav.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={on(href) ? "page" : undefined}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${on(href) ? "text-brand-blue" : "text-slate-500"}`}>
          <Icon aria-hidden className="h-5 w-5" />{label}
        </Link>
      ))}
    </nav>
  );
}

export function PartnerTabs({ variant }: { variant: "top" | "bottom" }) {
  return <Tabs path={usePathname()} variant={variant} />;
}
export function PartnerTabsStatic({ variant }: { variant: "top" | "bottom" }) {
  return <Tabs path={null} variant={variant} />;
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Bookings", icon: "📋" },
  { href: "/admin/calendar", label: "Calendar", icon: "📅" },
  { href: "/admin/team", label: "Team", icon: "🚚" },
  { href: "/admin/pricing", label: "Pricing", icon: "💲" },
  { href: "/admin/website", label: "Website", icon: "🌐" },
];

export function AdminNav({ variant }: { variant: "top" | "bottom" }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" || path.startsWith("/admin/bookings") : path.startsWith(href));
  if (variant === "top")
    return (
      <nav aria-label="Admin" className="flex gap-5 font-semibold">
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}
            className={active(i.href) ? "text-brand-blue underline underline-offset-4" : "hover:text-brand-blue"}>{i.label}</Link>
        ))}
      </nav>
    );
  return (
    <nav aria-label="Admin" className="grid grid-cols-5">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}
          className={`flex flex-col items-center py-2 text-xs font-semibold ${active(i.href) ? "text-brand-blue" : "text-neutral-600"}`}>
          <span aria-hidden className="text-xl">{i.icon}</span>{i.label}
        </Link>
      ))}
    </nav>
  );
}

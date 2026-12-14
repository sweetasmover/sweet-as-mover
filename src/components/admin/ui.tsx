import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { serviceLabels, statusLabels } from "@/lib/admin/labels";

export const btn = {
  primary: "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-blue-dark disabled:opacity-60",
  secondary: "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50",
  accent: "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-brand-ink shadow-sm hover:brightness-95",
  danger: "inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50",
};
export const field = "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20";

export function PageHeader({ title, subtitle, actions, back }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-1 inline-block text-sm font-medium text-slate-500 hover:text-brand-blue">← {back.label}</Link>}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-slate-600">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon: Icon, actions, children, className = "", pad = true }: { title?: React.ReactNode; icon?: LucideIcon; actions?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">{Icon && <Icon aria-hidden className="h-4 w-4 text-slate-400" />}{title}</h2>
          {actions}
        </header>
      )}
      <div className={pad ? "p-4 sm:p-5" : ""}>{children}</div>
    </section>
  );
}

const statusTone: Record<string, string> = {
  request: "bg-blue-50 text-blue-700 ring-blue-600/20", needs_review: "bg-amber-50 text-amber-800 ring-amber-600/30",
  quoted: "bg-violet-50 text-violet-700 ring-violet-600/20", held: "bg-orange-50 text-orange-800 ring-orange-600/30",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", in_progress: "bg-teal-50 text-teal-700 ring-teal-600/20",
  completed: "bg-slate-100 text-slate-700 ring-slate-500/20", cancelled: "bg-red-50 text-red-700 ring-red-600/20",
  expired: "bg-slate-50 text-slate-500 ring-slate-400/20",
};
const statusDot: Record<string, string> = {
  request: "bg-blue-500", needs_review: "bg-amber-500", quoted: "bg-violet-500", held: "bg-orange-500", confirmed: "bg-emerald-500",
  in_progress: "bg-teal-500", completed: "bg-slate-400", cancelled: "bg-red-500", expired: "bg-slate-300",
};
export const statusShort: Record<string, string> = { ...statusLabels, held: "Awaiting deposit" };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusTone[status] ?? statusTone.expired}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${statusDot[status] ?? "bg-slate-400"}`} />{statusShort[status] ?? status}
    </span>
  );
}
export function ServiceBadge({ service }: { service: string }) {
  const tone = service === "fixed" ? "text-brand-blue bg-sky-50" : service === "hourly" ? "text-indigo-700 bg-indigo-50" : "text-orange-700 bg-orange-50";
  return <span className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ${tone}`}>{serviceLabels[service] ?? service}</span>;
}
export function TestBadge() {
  return <span className="rounded-md bg-yellow-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-yellow-800">Test</span>;
}

export function Stat({ label, value, hint, icon: Icon, href, tone = "blue" }: { label: string; value: React.ReactNode; hint?: string; icon: LucideIcon; href?: string; tone?: "blue" | "orange" | "green" | "slate" }) {
  const tones = { blue: "bg-sky-50 text-brand-blue", orange: "bg-orange-50 text-orange-600", green: "bg-emerald-50 text-emerald-600", slate: "bg-slate-100 text-slate-600" };
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <span className={`rounded-lg p-2 ${tones[tone]}`}><Icon aria-hidden className="h-4 w-4" /></span>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </>
  );
  const cls = "block rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
  return href ? <Link href={href} className={`${cls} transition hover:border-brand-blue/40 hover:shadow`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="rounded-full bg-slate-100 p-3"><Icon aria-hidden className="h-6 w-6 text-slate-400" /></span>
      <p className="mt-3 font-semibold text-slate-900">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function Initials({ name }: { name?: string | null }) {
  const i = (name ?? "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-brand-blue">{i || "?"}</span>;
}

/** Suburb-ish label from a full address: the part before the city, or the last part. */
export function shortAddress(a?: string | null): string {
  if (!a) return "";
  const parts = a.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) return a;
  const city = parts.findIndex((p) => /christchurch|ōtautahi/i.test(p));
  return city > 0 ? parts[city - 1] : parts[parts.length - 1];
}

/** Grey placeholder blocks shown while a page loads. */
export function PageSkeleton() {
  const bar = "animate-pulse rounded-lg bg-slate-200/70";
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className={`${bar} h-8 w-56`} />
      <div className={`${bar} mt-2 h-4 w-40`} />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className={`${bar} h-28 rounded-xl`} />)}</div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className={`${bar} h-72 rounded-xl xl:col-span-2`} />
        <div className={`${bar} h-72 rounded-xl`} />
      </div>
    </div>
  );
}

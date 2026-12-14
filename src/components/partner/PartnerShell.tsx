import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PartnerTabs, PartnerTabsStatic } from "./PartnerNav";

async function BusinessName({ name }: { name: Promise<string> }) {
  return <span className="truncate text-sm text-blue-100">{await name}</span>;
}

/** Mobile-first frame for Moving Partners: blue top bar, tabs at the bottom on phones and in the bar on computers. */
export function PartnerShell({ name, newJobs, children }: { name: Promise<string>; newJobs?: Promise<number>; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="sticky top-0 z-30 bg-brand-blue pt-[env(safe-area-inset-top)] text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2.5">
          <Link href="/partner/dashboard" className="flex min-w-0 items-center gap-2">
            <Image src="/images/logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-lg bg-white p-0.5" />
            <span className="min-w-0">
              <span className="block text-sm font-black leading-tight">Moving Partner</span>
              <Suspense fallback={<span className="block h-4 w-24" />}><BusinessName name={name} /></Suspense>
            </span>
          </Link>
          <div className="hidden md:block"><Suspense fallback={<PartnerTabsStatic variant="top" />}><PartnerTabs variant="top" newJobs={newJobs} /></Suspense></div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 md:pb-10">{children}</main>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <Suspense fallback={<PartnerTabsStatic variant="bottom" />}><PartnerTabs variant="bottom" newJobs={newJobs} /></Suspense>
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, FlaskConical, KeyRound, LogOut } from "lucide-react";
import { BottomNav, BottomNavStatic, SideNav, SideNavStatic } from "./AdminNav";
import { Initials } from "./ui";
import { LIVE_BOOKINGS } from "@/lib/supabase/env";

export type ShellUser = { name: string; role: string };

/** The dashboard frame: dark sidebar on computers, top bar + tab bar on phones. */
async function UserCard({ user, signOut }: { user: Promise<ShellUser>; signOut: (fd: FormData) => void | Promise<void> }) {
  const u = await user;
  return (
    <div className="rounded-xl bg-white/5 p-3">
      <div className="flex items-center gap-3">
        <Initials name={u.name} />
        <div className="min-w-0"><p className="truncate text-sm font-semibold text-white">{u.name}</p><p className="text-xs capitalize text-slate-400">{u.role}</p></div>
      </div>
      <div className="mt-3 flex gap-2">
        <Link href="/admin/set-password" className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/20"><KeyRound aria-hidden className="h-3.5 w-3.5" />Password</Link>
        <form action={signOut} className="flex-1"><button className="flex w-full items-center justify-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/20"><LogOut aria-hidden className="h-3.5 w-3.5" />Sign out</button></form>
      </div>
    </div>
  );
}
async function Avatar({ user }: { user: Promise<ShellUser> }) {
  return <Initials name={(await user).name} />;
}

/** The dashboard frame: dark sidebar on computers, top bar + tab bar on phones. It shows instantly; the user card and badges stream in. */
export function AdminShell({ user, badges, signOut, children }: { user: Promise<ShellUser>; badges: Promise<Record<string, number>>; signOut: (fd: FormData) => void | Promise<void>; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-brand-ink px-4 pb-4 pt-5 lg:flex">
        <Link href="/admin" className="flex items-center gap-3 px-2">
          <Image src="/icons/admin-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
          <span><span className="block text-base font-bold leading-tight text-white">SAM Office</span><span className="block text-xs text-slate-400">Sweet as Mover</span></span>
        </Link>
        <div className="mt-8 flex-1"><Suspense fallback={<SideNavStatic />}><SideNav badges={badges} /></Suspense></div>
        <a href="/" target="_blank" rel="noreferrer" className="mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 hover:text-white">
          <ExternalLink aria-hidden className="h-4 w-4" /> View website
        </a>
        <Suspense fallback={<div className="h-[104px] rounded-xl bg-white/5" />}><UserCard user={user} signOut={signOut} /></Suspense>
      </aside>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-2.5">
          <Link href="/admin" className="flex items-center gap-2 font-bold text-slate-900">
            <Image src="/icons/admin-192.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />SAM Office
          </Link>
          <Suspense fallback={<span className="h-9 w-9 rounded-full bg-slate-100" />}><Avatar user={user} /></Suspense>
        </div>
      </header>

      <div className="lg:pl-64">
        {!LIVE_BOOKINGS && <div className="flex items-center justify-center gap-2 bg-yellow-100 px-4 py-1.5 text-center text-xs font-medium text-yellow-900">
          <FlaskConical aria-hidden className="h-3.5 w-3.5 shrink-0" />Test mode: website bookings are saved as tests, and no payments or customer emails are sent.
        </div>}
        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <Suspense fallback={<BottomNavStatic />}><BottomNav badges={badges} /></Suspense>
      </div>
    </div>
  );
}

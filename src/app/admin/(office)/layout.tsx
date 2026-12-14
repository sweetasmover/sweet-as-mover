import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { signOut } from "./actions";
import { AdminNav } from "./AdminNav";

async function StaffBar() {
  const me = await requireOffice();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="hidden sm:inline">{me.name} ({me.role})</span>
      <Link href="/admin/set-password" className="underline">Password</Link>
      <form action={signOut}><button className="rounded-full border px-3 py-1">Sign out</button></form>
    </div>
  );
}

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2">
          <Link href="/admin" className="flex items-center gap-2 font-black">
            <Image src="/icons/admin-192.png" alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
            SAM Office
          </Link>
          <div className="hidden md:block"><Suspense fallback={null}><AdminNav variant="top" /></Suspense></div>
          <Suspense fallback={<span className="text-sm">…</span>}><StaffBar /></Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-4 md:pb-8">{children}</main>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <Suspense fallback={null}><AdminNav variant="bottom" /></Suspense>
      </div>
    </>
  );
}

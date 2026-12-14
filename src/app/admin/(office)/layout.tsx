import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { countNeedsAction } from "@/lib/admin/queries";
import { AdminShell } from "@/components/admin/AdminShell";
import { signOut } from "./actions";

async function Shell({ children }: { children: React.ReactNode }) {
  const me = await requireOffice();
  const n = await countNeedsAction();
  return <AdminShell user={{ name: me.name, role: me.role }} badges={{ "/admin/bookings": n }} signOut={signOut}>{children}</AdminShell>;
}

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-slate-50" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

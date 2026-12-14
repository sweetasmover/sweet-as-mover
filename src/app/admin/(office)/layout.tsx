import { requireOffice } from "@/lib/admin/auth";
import { countNeedsAction } from "@/lib/admin/queries";
import { AdminShell } from "@/components/admin/AdminShell";
import { signOut } from "./actions";

// The frame renders straight away; who's signed in and the badge count stream in alongside the page.
export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  const me = requireOffice();
  const user = me.then((m) => ({ name: m.name, role: m.role }));
  const badges = me.then(() => countNeedsAction()).then((n) => ({ "/admin/bookings": n }));
  return <AdminShell user={user} badges={badges} signOut={signOut}>{children}</AdminShell>;
}

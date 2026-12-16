import { requireOffice } from "@/lib/admin/auth";
import { countNeedsAction, countNewMessages, countPartnerApplications, countReminders } from "@/lib/admin/queries";
import { AdminShell } from "@/components/admin/AdminShell";
import { signOut } from "./actions";

// The frame renders straight away; who's signed in and the badge count stream in alongside the page.
export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  const me = requireOffice();
  const user = me.then((m) => ({ name: m.name, role: m.role }));
  const badges = me.then(() => Promise.all([countNeedsAction(), countPartnerApplications(), countNewMessages(), countReminders()]))
    .then(([bookings, partners, messages, reminders]) => ({ "/admin/bookings": bookings, "/admin/partners": partners, "/admin/messages": messages, "/admin/reminders": reminders }));
  return <AdminShell user={user} badges={badges} signOut={signOut}>{children}</AdminShell>;
}

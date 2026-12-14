import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { AddStaffForm } from "./AddStaffForm";
import { addBlock, addVehicle, approveStaff, declineStaff, toggleStaff } from "./actions";

const input = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm shadow-sm";

async function Team() {
  const me = await requireOffice();
  const canEdit = ["owner", "admin"].includes(me.role);
  const sb = await userClient();
  const [{ data: staff }, { data: vehicles }] = await Promise.all([
    sb.from("staff").select("*").order("active", { ascending: false }).order("full_name"),
    sb.from("vehicles").select("*").order("name"),
  ]);
  const pending = staff?.filter((s) => s.pending) ?? [];
  const current = staff?.filter((s) => !s.pending) ?? [];
  return (
    <div className="space-y-10">
      {pending.length > 0 && (
        <section className="rounded-xl border-2 border-brand-orange bg-orange-50 p-4">
          <h2 className="text-base font-semibold text-slate-900">Waiting for approval ({pending.length})</h2>
          <p className="text-sm text-neutral-700">These people created an account themselves. They can&apos;t see anything until you approve them. Only approve people you know.</p>
          <ul className="mt-3 space-y-3">
            {pending.map((s) => (
              <li key={s.id} className="rounded-lg bg-white p-3">
                <p className="font-semibold">{s.full_name}</p>
                <p className="text-sm text-neutral-700">{s.email}, requested {new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", dateStyle: "medium", timeStyle: "short" }).format(new Date(s.created_at))}</p>
                {canEdit ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <form action={approveStaff} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={s.id} />
                      <select name="role" aria-label={`Role for ${s.full_name}`} defaultValue="office" className={input}>
                        <option value="office">Office</option><option value="admin">Admin</option><option value="driver">Driver</option><option value="contractor">Contractor</option>
                      </select>
                      <button className="rounded-lg bg-brand-blue px-4 py-1.5 font-bold text-white">Approve</button>
                    </form>
                    <form action={declineStaff}><input type="hidden" name="id" value={s.id} />
                      <button className="rounded-full border-2 border-neutral-400 px-4 py-1 font-semibold">Decline</button></form>
                  </div>
                ) : <p className="mt-1 text-sm">Ask the owner to approve.</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-semibold text-slate-900">Staff and drivers</h2>
        <p className="text-sm text-slate-600">Owner, admin and office staff can sign in to this dashboard with the email listed here. Drivers and contractors will get their own portal later.</p>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-neutral-100"><tr><th className="p-2">Name</th><th className="p-2">Role</th><th className="hidden p-2 md:table-cell">Email</th><th className="hidden p-2 md:table-cell">Phone</th><th className="hidden p-2 sm:table-cell">Sign-in</th><th className="p-2">Status</th></tr></thead>
          <tbody>
            {current.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-2"><span className="font-medium">{s.full_name}</span>
                  <span className="block break-all text-xs text-slate-500 md:hidden">{[s.email, s.phone].filter(Boolean).join(" · ")}</span></td>
                <td className="p-2 capitalize">{s.role}</td><td className="hidden break-all p-2 md:table-cell">{s.email}</td><td className="hidden p-2 md:table-cell">{s.phone}</td>
                <td className="hidden p-2 sm:table-cell">{s.user_id ? "Linked" : "Not yet"}</td>
                <td className="p-2">
                  {canEdit && s.id !== me.staffId ? (
                    <form action={toggleStaff}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={String(!s.active)} />
                      <button className="py-1 text-left underline">{s.active ? "Active (deactivate)" : "Inactive (activate)"}</button></form>
                  ) : s.active ? "Active" : "Inactive"}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {canEdit && <AddStaffForm />}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-semibold text-slate-900">Trucks</h2>
        <p className="text-sm text-slate-600">Capacity and payload are private: they are only used for staff fit checks and are never shown to customers.</p>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-neutral-100"><tr><th className="p-2">Name</th><th className="p-2">Registration</th><th className="p-2">Capacity <span className="hidden sm:inline">(private)</span></th><th className="p-2">Payload <span className="hidden sm:inline">(private)</span></th></tr></thead>
          <tbody>
            {vehicles?.map((v) => (
              <tr key={v.id} className="border-t"><td className="p-2">{v.name}</td><td className="p-2">{v.registration}</td><td className="p-2">{v.capacity_m3 ?? "not set"}{v.capacity_m3 != null ? " m³" : ""}</td><td className="p-2">{v.payload_kg ?? "not set"}{v.payload_kg != null ? " kg" : ""}</td></tr>
            ))}
            {!vehicles?.length && <tr><td colSpan={4} className="p-3 text-slate-600">No trucks added yet. Until fleet settings are added, every truck booking needs staff review.</td></tr>}
          </tbody>
        </table></div>
        {canEdit && (
          <form action={addVehicle} className="mt-3 flex flex-wrap items-end gap-2">
            <input name="name" required placeholder="Name, e.g. Big truck" aria-label="Truck name" className={input} />
            <input name="registration" placeholder="Registration" aria-label="Registration" className={input} />
            <input name="capacity_m3" type="number" step="0.1" placeholder="Capacity m³" aria-label="Capacity in cubic metres" className={input} />
            <input name="payload_kg" type="number" placeholder="Payload kg" aria-label="Payload in kilograms" className={input} />
            <button className="rounded-lg bg-brand-blue px-4 py-1.5 font-bold text-white">Add truck</button>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-semibold text-slate-900">Block time</h2>
        <p className="text-sm text-slate-600">Truck maintenance or staff leave. Times are Christchurch time. A block can&apos;t overlap a job that&apos;s already booked.</p>
        <form action={addBlock} className="mt-3 flex flex-wrap items-end gap-2">
          <select name="target" required aria-label="Truck or person" className={input}>
            {vehicles?.map((v) => <option key={v.id} value={`vehicle:${v.id}`}>Truck: {v.name}</option>)}
            {staff?.filter((s) => s.active).map((s) => <option key={s.id} value={`staff:${s.id}`}>{s.full_name}</option>)}
          </select>
          <select name="kind" aria-label="Type" className={input}><option value="maintenance">Maintenance</option><option value="leave">Leave</option></select>
          <label className="text-sm">From <input name="start" type="datetime-local" required className={input} /></label>
          <label className="text-sm">To <input name="end" type="datetime-local" required className={input} /></label>
          <button className="rounded-lg bg-brand-blue px-4 py-1.5 font-bold text-white">Add block</button>
        </form>
      </section>
    </div>
  );
}

export default function TeamPage() {
  return (
    <>
      <PageHeader title="Team and trucks" subtitle="Staff, sign-in access, trucks and time off." />
      <Suspense fallback={<PageSkeleton />}><Team /></Suspense>
    </>
  );
}

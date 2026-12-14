import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { addBlock, addStaff, addVehicle, toggleStaff } from "./actions";

const input = "rounded-lg border-2 border-neutral-300 px-2 py-1";

async function Team() {
  const me = await requireOffice();
  const canEdit = ["owner", "admin"].includes(me.role);
  const sb = await userClient();
  const [{ data: staff }, { data: vehicles }] = await Promise.all([
    sb.from("staff").select("*").order("active", { ascending: false }).order("full_name"),
    sb.from("vehicles").select("*").order("name"),
  ]);
  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-xl font-bold">Staff and drivers</h2>
        <p className="text-sm text-neutral-600">Owner, admin and office staff can sign in to this dashboard with the email listed here. Drivers and contractors will get their own portal later.</p>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="bg-neutral-100"><tr><th className="p-2">Name</th><th className="p-2">Role</th><th className="p-2">Email</th><th className="p-2">Phone</th><th className="p-2">Sign-in</th><th className="p-2">Status</th></tr></thead>
          <tbody>
            {staff?.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-2">{s.full_name}</td><td className="p-2">{s.role}</td><td className="p-2">{s.email}</td><td className="p-2">{s.phone}</td>
                <td className="p-2">{s.user_id ? "Linked" : "Not yet"}</td>
                <td className="p-2">
                  {canEdit && s.id !== me.staffId ? (
                    <form action={toggleStaff}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={String(!s.active)} />
                      <button className="underline">{s.active ? "Active (deactivate)" : "Inactive (activate)"}</button></form>
                  ) : s.active ? "Active" : "Inactive"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {canEdit && (
          <form action={addStaff} className="mt-3 flex flex-wrap items-end gap-2">
            <input name="full_name" required placeholder="Full name" aria-label="Full name" className={input} />
            <input name="email" type="email" placeholder="Email" aria-label="Email" className={input} />
            <input name="phone" placeholder="Phone" aria-label="Phone" className={input} />
            <select name="role" aria-label="Role" className={input} defaultValue="driver">
              <option value="driver">Driver</option><option value="contractor">Contractor</option><option value="office">Office</option><option value="admin">Admin</option><option value="owner">Owner</option>
            </select>
            <button className="rounded-full bg-brand-blue px-4 py-1.5 font-bold text-white">Add person</button>
          </form>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Trucks</h2>
        <p className="text-sm text-neutral-600">Capacity and payload are private: they are only used for staff fit checks and are never shown to customers.</p>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="bg-neutral-100"><tr><th className="p-2">Name</th><th className="p-2">Registration</th><th className="p-2">Capacity (private)</th><th className="p-2">Payload (private)</th></tr></thead>
          <tbody>
            {vehicles?.map((v) => (
              <tr key={v.id} className="border-t"><td className="p-2">{v.name}</td><td className="p-2">{v.registration}</td><td className="p-2">{v.capacity_m3 ?? "not set"}{v.capacity_m3 != null ? " m³" : ""}</td><td className="p-2">{v.payload_kg ?? "not set"}{v.payload_kg != null ? " kg" : ""}</td></tr>
            ))}
            {!vehicles?.length && <tr><td colSpan={4} className="p-3 text-neutral-600">No trucks added yet. Until fleet settings are added, every truck booking needs staff review.</td></tr>}
          </tbody>
        </table>
        {canEdit && (
          <form action={addVehicle} className="mt-3 flex flex-wrap items-end gap-2">
            <input name="name" required placeholder="Name, e.g. Big truck" aria-label="Truck name" className={input} />
            <input name="registration" placeholder="Registration" aria-label="Registration" className={input} />
            <input name="capacity_m3" type="number" step="0.1" placeholder="Capacity m³" aria-label="Capacity in cubic metres" className={input} />
            <input name="payload_kg" type="number" placeholder="Payload kg" aria-label="Payload in kilograms" className={input} />
            <button className="rounded-full bg-brand-blue px-4 py-1.5 font-bold text-white">Add truck</button>
          </form>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Block time</h2>
        <p className="text-sm text-neutral-600">Truck maintenance or staff leave. Times are Christchurch time. A block can&apos;t overlap a job that&apos;s already booked.</p>
        <form action={addBlock} className="mt-3 flex flex-wrap items-end gap-2">
          <select name="target" required aria-label="Truck or person" className={input}>
            {vehicles?.map((v) => <option key={v.id} value={`vehicle:${v.id}`}>Truck: {v.name}</option>)}
            {staff?.filter((s) => s.active).map((s) => <option key={s.id} value={`staff:${s.id}`}>{s.full_name}</option>)}
          </select>
          <select name="kind" aria-label="Type" className={input}><option value="maintenance">Maintenance</option><option value="leave">Leave</option></select>
          <label className="text-sm">From <input name="start" type="datetime-local" required className={input} /></label>
          <label className="text-sm">To <input name="end" type="datetime-local" required className={input} /></label>
          <button className="rounded-full bg-brand-blue px-4 py-1.5 font-bold text-white">Add block</button>
        </form>
      </section>
    </div>
  );
}

export default function TeamPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-black">Staff and trucks</h1>
      <Suspense fallback={<p>Loading…</p>}><Team /></Suspense>
    </>
  );
}

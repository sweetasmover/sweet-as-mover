"use client";
import { useActionState } from "react";
import { addStaff, type AddState } from "./actions";

const input = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm shadow-sm";

export function AddStaffForm() {
  const [state, action, pending] = useActionState<AddState, FormData>(addStaff, {});
  return (
    <form action={action} className="mt-3 space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <input name="full_name" required placeholder="Full name" aria-label="Full name" className={input} />
        <input name="email" type="email" placeholder="Email" aria-label="Email" className={input} />
        <input name="phone" placeholder="Phone" aria-label="Phone" className={input} />
        <select name="role" aria-label="Role" className={input} defaultValue="driver">
          <option value="driver">Driver</option><option value="contractor">Contractor</option><option value="office">Office</option><option value="admin">Admin</option><option value="owner">Owner</option>
        </select>
        <button disabled={pending} className="rounded-lg bg-brand-blue px-4 py-1.5 font-bold text-white disabled:opacity-60">{pending ? "Adding…" : "Add person"}</button>
      </div>
      {state.ok && !pending && <p role="status" className="text-sm font-semibold text-emerald-700">{state.ok}</p>}
      {state.error && !pending && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
    </form>
  );
}

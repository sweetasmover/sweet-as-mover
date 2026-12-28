"use client";
import { useActionState } from "react";
import { btn, field } from "@/components/admin/ui";
import { saveVehicle, type AddState } from "./actions";

type Truck = { id: string; name: string; registration: string | null; vehicle_type: string; capacity_m3: number | null; payload_kg: number | null; tail_lift: boolean; equipment: string };
const TYPES = ["Truck", "Box truck", "Furniture truck", "Van", "Ute and trailer"];

export function TruckForm({ truck: t }: { truck?: Truck }) {
  const [state, action, pending] = useActionState<AddState, FormData>(saveVehicle, {});
  const lab = "block font-medium text-slate-700", box = `${field} mt-1`, list = `types-${t?.id ?? "new"}`;
  return (
    <form action={action} className="mt-3 grid grid-cols-2 gap-3 text-sm">
      <input type="hidden" name="id" value={t?.id ?? ""} />
      <label className={lab}>Name<input name="name" required maxLength={80} defaultValue={t?.name} placeholder="e.g. Big truck" className={box} /></label>
      <label className={lab}>Registration<input name="registration" maxLength={20} defaultValue={t?.registration ?? ""} className={box} /></label>
      <label className={`${lab} col-span-2 sm:col-span-1`}>Type, as customers see it<input name="vehicle_type" list={list} required maxLength={60} defaultValue={t?.vehicle_type ?? "Truck"} className={box} /><datalist id={list}>{TYPES.map((x) => <option key={x} value={x} />)}</datalist></label>
      <label className="col-span-2 flex min-h-10 items-center gap-2.5 self-end font-medium text-slate-800 sm:col-span-1"><input type="checkbox" name="tail_lift" defaultChecked={t?.tail_lift} className="h-5 w-5 accent-brand-blue" />Has a tail lift</label>
      <label className={lab}>Capacity (m³)<input name="capacity_m3" type="number" step="0.1" min="0" max="200" defaultValue={t?.capacity_m3 ?? ""} className={box} /></label>
      <label className={lab}>Payload (kg)<input name="payload_kg" type="number" min="0" max="50000" defaultValue={t?.payload_kg ?? ""} className={box} /></label>
      <label className={`${lab} col-span-2`}>Equipment on board<input name="equipment" maxLength={300} defaultValue={t?.equipment} placeholder="e.g. 2 trolleys, 40 blankets, straps" className={box} /></label>
      <div className="col-span-2 flex items-center gap-3"><button disabled={pending} className={btn.primary}>{pending ? "Saving…" : t ? "Save truck" : "Add truck"}</button>
        {state.error && <p role="alert" className="font-medium text-red-700">{state.error}</p>}{state.ok && <p role="status" className="font-medium text-emerald-800">{state.ok}</p>}</div>
    </form>
  );
}

"use client";
import { Select, Toggle } from "./Fields";
import { AddressField } from "./AddressField";
import { RESTRICTIONS, stopFlags, type RestrictionId } from "@/lib/booking/stops";
export { stopFlags };

export type Stop = {
  kind: "pickup" | "dropoff";
  address: string;
  property: string;
  stairs: string;
  lift: boolean;
  restrictions: RestrictionId[];
};

export const newStop = (kind: Stop["kind"]): Stop => ({
  kind, address: "", property: "House", stairs: "None", lift: false, restrictions: [],
});

export function StopsEditor({ stops, onChange, errors }: { stops: Stop[]; onChange: (s: Stop[]) => void; errors?: Record<number, string> }) {
  const update = (i: number, patch: Partial<Stop>) => onChange(stops.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const remove = (i: number) => onChange(stops.filter((_, j) => j !== i));
  const add = (kind: Stop["kind"]) => {
    // keep pickups before drop-offs
    const lastPickup = stops.map((s) => s.kind).lastIndexOf("pickup");
    const next = [...stops];
    if (kind === "pickup") next.splice(lastPickup + 1, 0, newStop("pickup"));
    else next.push(newStop("dropoff"));
    onChange(next);
  };
  const count = (kind: Stop["kind"]) => stops.filter((s) => s.kind === kind).length;

  return (
    <div className="space-y-4">
      {stops.map((s, i) => {
        const n = stops.slice(0, i + 1).filter((x) => x.kind === s.kind).length;
        const title = s.kind === "pickup" ? (n === 1 ? "Pickup" : `Extra pickup ${n - 1}`) : n === 1 ? "Drop-off" : `Extra drop-off ${n - 1}`;
        const flags = stopFlags(s);
        return (
          <fieldset key={i} className="rounded-xl border border-neutral-300 p-4">
            <legend className="px-1 font-bold">{title}</legend>
            <div className="space-y-3">
              <AddressField label={s.kind === "pickup" ? "Pickup address" : "Drop-off address"} value={s.address} onChange={(v) => update(i, { address: v })} error={errors?.[i]} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Property type" value={s.property} onChange={(v) => update(i, { property: v })}
                  options={["House", "Townhouse", "Apartment", "Office", "Storage unit", "Other"]} />
                <Select label="Stairs" value={s.stairs} onChange={(v) => update(i, { stairs: v })}
                  options={["None", "A few steps", "1 flight", "2 flights", "3 or more flights"]} />
              </div>
              {s.stairs !== "None" && <Toggle label="There's a lift we can use" checked={s.lift} onChange={(v) => update(i, { lift: v })} />}
              <fieldset className="rounded-lg bg-neutral-100 p-3">
                <legend className="font-semibold">{s.kind === "pickup" ? "Restrictions at collection" : "Restrictions at delivery"}</legend>
                <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
                  {RESTRICTIONS.map((r) => {
                    const on = (s.restrictions ?? []).includes(r.id);
                    return (
                      <label key={r.id} className="flex min-h-11 cursor-pointer items-start gap-2 py-1 text-sm">
                        <input type="checkbox" checked={on} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-blue"
                          onChange={() => update(i, { restrictions: on ? (s.restrictions ?? []).filter((x) => x !== r.id) : [...(s.restrictions ?? []), r.id] })} />
                        <span><span className="font-semibold">{r.label}:</span> {r.hint}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {flags.length > 0 && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Noted: {flags.join(", ")}. This can add time, so we&apos;ll factor it in.</p>
              )}
              {count(s.kind) > 1 && (
                <button type="button" onClick={() => remove(i)} className="text-sm font-semibold text-red-700 underline">Remove this stop</button>
              )}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => add("pickup")} className="rounded-full border-2 border-brand-blue px-4 py-2 font-semibold text-brand-blue">+ Add another pickup</button>
        <button type="button" onClick={() => add("dropoff")} className="rounded-full border-2 border-brand-blue px-4 py-2 font-semibold text-brand-blue">+ Add another drop-off</button>
      </div>
    </div>
  );
}

"use client";
import { useActionState } from "react";
import { Lock, Send } from "lucide-react";
import { Card, btn, field } from "@/components/admin/ui";
import { REGIONS, jobTypeLabels } from "@/lib/partners/constants";
import type { OfferState } from "../actions";

export type OfferPrefill = Partial<Record<
  "booking_reference" | "job_type" | "region" | "from_area" | "to_area" | "move_date" | "start_time" | "est_hours" | "movers_required" |
  "volume_m3" | "property" | "access_notes" | "customer_price" | "customer_name" | "customer_phone" | "pickup_address" | "dropoff_address" | "instructions", string>>;

function F({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="font-medium text-slate-800">{label}</span>{hint && <span className="block text-xs text-slate-500">{hint}</span>}<span className="mt-1 block">{children}</span></label>;
}

export function NewOfferForm({ prefill, partners, action }: { prefill: OfferPrefill; partners: { id: string; business_name: string }[]; action: (s: OfferState, f: FormData) => Promise<OfferState> }) {
  const [state, submit, pending] = useActionState(action, {});
  const p = prefill;
  return (
    <form action={submit} className="grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
      <input type="hidden" name="booking_reference" value={p.booking_reference ?? ""} />
      <div className="space-y-6 lg:col-span-2">
        <Card title="What partners see before accepting">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Job type"><select name="job_type" defaultValue={p.job_type ?? "fixed"} className={field}>{Object.entries(jobTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></F>
            <F label="Region"><select name="region" defaultValue={p.region ?? "Christchurch"} className={field}>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select></F>
            <F label="From (suburb or town)" hint="Approximate only, not the street address."><input name="from_area" required maxLength={80} defaultValue={p.from_area} className={field} /></F>
            <F label="To (suburb or town)"><input name="to_area" maxLength={80} defaultValue={p.to_area} className={field} /></F>
            <F label="Date"><input type="date" name="move_date" required defaultValue={p.move_date} className={field} /></F>
            <F label="Start time"><input name="start_time" maxLength={20} defaultValue={p.start_time} placeholder="8:00 am" className={field} /></F>
            <F label="Estimated hours"><input name="est_hours" inputMode="decimal" defaultValue={p.est_hours} className={field} /></F>
            <F label="Movers required"><input name="movers_required" type="number" min={1} max={20} required defaultValue={p.movers_required ?? "2"} className={field} /></F>
            <F label="Volume (m³)" hint="Helps partners judge truck size."><input name="volume_m3" inputMode="decimal" defaultValue={p.volume_m3} className={field} /></F>
            <F label="Property"><input name="property" maxLength={120} defaultValue={p.property} placeholder="3-bedroom house" className={field} /></F>
          </div>
          <div className="mt-4 grid gap-4">
            <F label="Access notes"><textarea name="access_notes" rows={2} maxLength={500} defaultValue={p.access_notes} placeholder="Stairs, long walk, parking" className={field} /></F>
            <F label="Equipment needed"><input name="equipment" maxLength={300} placeholder="Trolley, blankets, straps" className={field} /></F>
          </div>
        </Card>
        <Card title="Shared only after a partner accepts" actions={<span className="flex items-center gap-1 text-xs text-slate-500"><Lock aria-hidden className="h-3.5 w-3.5" />Private</span>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Customer name"><input name="customer_name" maxLength={120} defaultValue={p.customer_name} className={field} /></F>
            <F label="Customer phone"><input name="customer_phone" maxLength={40} defaultValue={p.customer_phone} className={field} /></F>
            <F label="Pick-up address"><input name="pickup_address" maxLength={300} defaultValue={p.pickup_address} className={field} /></F>
            <F label="Drop-off address"><input name="dropoff_address" maxLength={300} defaultValue={p.dropoff_address} className={field} /></F>
          </div>
          <div className="mt-4"><F label="Instructions"><textarea name="instructions" rows={3} maxLength={1000} defaultValue={p.instructions} className={field} /></F></div>
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Payout and who can accept">
          <div className="space-y-4">
            <F label="Partner payout (NZD, excl GST)" hint="The amount the partner sees and earns."><input name="payout" required inputMode="decimal" placeholder="420" className={field} /></F>
            <F label="Customer price (NZD)" hint="Office only, to show your margin."><input name="customer_price" inputMode="decimal" defaultValue={p.customer_price} className={field} /></F>
            <F label="Offer to">
              <select name="offered_to" defaultValue="" className={field}>
                <option value="">All approved partners (first to accept)</option>
                {partners.map((x) => <option key={x.id} value={x.id}>Only {x.business_name}</option>)}
              </select>
            </F>
            {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
            <button disabled={pending} className={`${btn.primary} w-full`}><Send aria-hidden className="h-4 w-4" />{pending ? "Posting…" : "Post job offer"}</button>
            <p className="text-xs text-slate-500">Partners aren&apos;t notified automatically yet. Give your partners a heads-up if it&apos;s urgent.</p>
          </div>
        </Card>
      </div>
    </form>
  );
}

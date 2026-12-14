"use client";
import { useActionState } from "react";
import type { PricingConfig } from "@/lib/pricingConfig";
import { savePricing, type SaveState } from "./actions";

const d = (c: number | null | undefined) => (c == null ? "" : String(c / 100));

function F({ name, label, def, hint, step = "0.01", suffix }: { name: string; label: string; def: string | number; hint?: string; step?: string; suffix?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <span className="mt-1 flex items-center gap-2">
        <input name={name} defaultValue={def} type="number" step={step} min="0" className="w-32 rounded-lg border border-slate-300 shadow-sm px-2 py-1" />
        {suffix && <span className="text-sm text-slate-600">{suffix}</span>}
      </span>
      {hint && <span className="block text-xs text-slate-600">{hint}</span>}
    </label>
  );
}

export function PricingForm({ cfg, canEdit }: { cfg: PricingConfig; canEdit: boolean }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePricing, {});
  const movers = ["1", "2", "3", "4"];
  return (
    <form action={action} className="space-y-6">
      <fieldset disabled={!canEdit || pending} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Hourly (truck and movers)</h2>
          <p className="text-sm text-slate-600">Dollars per hour. Leave blank for options you don&apos;t want to price online; customers will see &quot;Quote needed&quot;.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            {movers.map((m) => <F key={`s${m}`} name={`standard_${m}`} label={`Standard, ${m} mover${m === "1" ? "" : "s"}`} def={d(cfg.hourly.rates.standard[m])} suffix="$/h" />)}
            {movers.map((m) => <F key={`p${m}`} name={`premium_${m}`} label={`Premium, ${m} mover${m === "1" ? "" : "s"}`} def={d(cfg.hourly.rates.premium[m])} suffix="$/h" />)}
            <F name="hourlyMin" label="Minimum hours" def={cfg.hourly.minimumHours} step="0.25" />
            <F name="hourlyInc" label="Billing increment" def={cfg.hourly.incrementMinutes} step="1" suffix="min" />
            <F name="packingRate" label="Packing, per packer" def={d(cfg.hourly.packingPerPackerCentsPerHour)} suffix="$/h" />
            <F name="supplies" label="Packing supplies" def={d(cfg.hourly.suppliesCents)} suffix="$" hint="Blank = price on request" />
          </div>
          <p className="mt-3 text-sm font-semibold">Suggested hours by move size (shown as an example to customers)</p>
          <div className="mt-1 grid gap-4 sm:grid-cols-3 lg:grid-cols-6 [&>*]:min-w-0">
            {["0", "1", "2", "3", "4", "5"].map((b) => <F key={b} name={`beds_${b}`} label={b === "0" ? "Studio" : b === "5" ? "5+ bed" : `${b} bed`} def={cfg.hourly.suggestedHoursByBedrooms[b]} step="0.25" suffix="h" />)}
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Helper hire</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            <F name="helperRate" label="Per helper" def={d(cfg.helpers.perHelperCentsPerHour)} suffix="$/h" />
            <F name="helperMin" label="Minimum hours" def={cfg.helpers.minimumHours} step="0.25" />
            <F name="helperInc" label="Billing increment" def={cfg.helpers.incrementMinutes} step="1" suffix="min" />
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Fixed price model</h2>
          <p className="text-sm text-slate-600">Every fixed price stays provisional until approved by the office.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            <F name="fixedRate" label="Crew and truck rate" def={d(cfg.fixed.crewRateCentsPerHour)} suffix="$/h" />
            <F name="handling" label="Handling time per m³" def={cfg.fixed.handlingHoursPerM3} step="0.05" suffix="h" />
            <F name="perLeg" label="Drive time per leg" def={cfg.fixed.minutesPerLeg} step="1" suffix="min" />
            <F name="yard" label="Yard travel (out and back)" def={cfg.fixed.yardMinutes} step="1" suffix="min" />
            <F name="access" label="Per access issue" def={cfg.fixed.accessMinutesPerFlag} step="1" suffix="min" />
            <F name="heavy" label="Per heavy item" def={cfg.fixed.heavyItemMinutes} step="1" suffix="min" />
            <F name="fixedMin" label="Minimum hours" def={cfg.fixed.minimumHours} step="0.25" />
            <F name="fixedInc" label="Rounding" def={cfg.fixed.incrementMinutes} step="1" suffix="min" />
            <F name="validDays" label="Quote valid for" def={cfg.fixed.quoteValidDays} step="1" suffix="days" />
          </div>
          <label className="mt-3 flex items-center gap-2"><input type="checkbox" name="sameDay" defaultChecked={cfg.fixed.sameDayNeedsReview} className="h-5 w-5" /> Same-day moves always need review</label>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Deposit and GST</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <F name="depositPercent" label="Deposit" def={cfg.depositPercent} step="1" suffix="%" hint="0 = no deposit" />
            <label className="block"><span className="text-sm font-semibold">GST wording on quotes</span>
              <input name="gstNote" defaultValue={cfg.gstNote} className="mt-1 w-full rounded-lg border border-slate-300 shadow-sm px-2 py-1" /></label>
          </div>
        </section>
        <label className="block"><span className="font-semibold">What changed? (saved in the history)</span>
          <input name="note" className="mt-1 w-full rounded-lg border border-slate-300 shadow-sm px-3 py-2" /></label>
      </fieldset>
      {state.error && <p role="alert" className="font-semibold text-red-700">{state.error}</p>}
      {state.ok && <p role="status" className="font-semibold text-green-800">Saved. New quotes use these rates now. Existing quotes keep their original price.</p>}
      {canEdit ? (
        <button disabled={pending} className="rounded-full bg-brand-orange px-6 py-3 font-bold disabled:opacity-60">{pending ? "Saving…" : "Save new rates"}</button>
      ) : <p className="text-slate-600">Only the owner or an admin can change prices.</p>}
    </form>
  );
}

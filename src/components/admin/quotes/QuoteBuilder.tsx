"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, CalendarClock, ClipboardList, DollarSign, Eye, FileText, ListChecks, MapPin, Plus, Save, Trash2, Truck, Wallet } from "lucide-react";
import { copyQuote, saveQuote } from "@/app/admin/(office)/bookings/[ref]/quote/actions";
import { Card, btn, field } from "@/components/admin/ui";
import { CHARGE_MODES, SERVICES, TIMED, TIME_MODES, hasDelivery, isStandard, kindShort, optionName, type ChargeMode, type ServiceId } from "@/lib/quotes/catalogue";
import { VARIABLES, checkMessage, finalMessage } from "@/lib/quotes/message";
import { applyTemplate, fromFleet, movingRate, prefill, type BookingForQuote, type Fleet } from "@/lib/quotes/prefill";
import { customerOffer } from "@/lib/quotes/present";
import { checkQuote, priceQuote, warnQuote } from "@/lib/quotes/price";
import type { QuoteGeneral, QuoteInput, QuoteTemplate, ServiceCharge } from "@/lib/quotes/schema";
import type { PricingConfig } from "@/lib/pricingConfig";
import { formatNZD } from "@/lib/settings";
import { DepositFields, Lines, Money, NumBox, Pick, TextBox, Tick, lab } from "./inputs";
import { SendPanel, type OtherDraft } from "./SendPanel";

type Props = {
  booking: BookingForQuote; requested: string; routeKm: { km: number; estimated: boolean } | null;
  templates: QuoteTemplate[]; general: QuoteGeneral; pricing: PricingConfig; fleet: Fleet[];
  me: { name: string; canSend: boolean }; today: string; emailOn: boolean;
  start: { input: QuoteInput; templateId: string | null; id: string | null; updatedAt: string | null; option: number; version: number };
  drafts: OtherDraft[];
};
const blank: ServiceCharge = { on: false, mode: "fixed", rateCents: null, hours: null, cents: null };

/**
 * Next.js keeps a page's state when you leave it and come back. For a new quote that has already been saved, that would
 * put the next new quote on top of the last one, so the form starts again.
 */
export function QuoteBuilder(p: Props) {
  const [run, setRun] = useState(0);
  const saved = useRef(false), left = useRef(false);
  useEffect(() => {
    if (left.current && saved.current) { saved.current = false; setRun((n) => n + 1); }
    left.current = false;
    return () => { left.current = true; };
  }, []);
  return <Builder key={run} {...p} onCreated={() => { saved.current = true; }} />;
}

function Builder(p: Props & { onCreated: () => void }) {
  const router = useRouter();
  const [i, setI] = useState(p.start.input);
  const [templateId, setTemplateId] = useState(p.start.templateId);
  const [saved, setSaved] = useState({ id: p.start.id, updatedAt: p.start.updatedAt, json: p.start.id ? JSON.stringify(p.start.input) : "", option: p.start.option });
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const [busy, startBusy] = useTransition();
  const dirty = JSON.stringify(i) !== saved.json;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<QuoteInput>) => setI((x) => ({ ...x, ...patch }));
  const price = (patch: Partial<QuoteInput["pricing"]>) => setI((x) => ({ ...x, pricing: { ...x.pricing, ...patch } }));
  const when = (patch: Partial<QuoteInput["schedule"]>) => setI((x) => ({ ...x, schedule: { ...x.schedule, ...patch } }));
  const service = (id: ServiceId, patch: Partial<ServiceCharge>) => setI((x) => ({ ...x, services: { ...x.services, [id]: { ...blank, ...(isStandard(id) ? { mode: "included" as const } : {}), ...x.services[id], ...patch } } }));

  const ctx = { staffName: i.sender || p.me.name, paymentInstructions: p.general.paymentInstructions };
  const q = useMemo(() => priceQuote(i), [i]);
  const msg = finalMessage(i, ctx);
  const problems = [...checkQuote(i, p.today), ...checkMessage(i, ctx)];
  const warnings = warnQuote(i, p.booking.volume_m3);
  const labour = i.kind === "labour", hourly = i.pricing.mode === "hourly";

  function pickTemplate(id: string) {
    const t = p.templates.find((x) => x.id === id);
    if (!t) return;
    if (i.edited && !window.confirm("Changing the template replaces the message you edited. Carry on?")) return;
    setTemplateId(id);
    setI(applyTemplate(i, prefill(p.booking, t, p.general, p.pricing, p.fleet)));
  }
  /** Follows the saved rates while staff haven't typed their own. */
  function setMovers(n: number) {
    const was = movingRate(p.pricing, i.kind, p.booking.details.tier, i.movers);
    setI((x) => ({ ...x, movers: n, pricing: { ...x.pricing, hourlyCents: x.pricing.hourlyCents == null || x.pricing.hourlyCents === was ? movingRate(p.pricing, x.kind, p.booking.details.tier, n) : x.pricing.hourlyCents } }));
  }
  async function save(): Promise<string | null> {
    if (!dirty && saved.id) return saved.id;
    const now = i;
    const r = await saveQuote({ bookingId: p.booking.id, id: saved.id, updatedAt: saved.updatedAt, templateId, input: now });
    if (r.error || !r.id) { setError(r.error ?? "Couldn't save."); return null; }
    setError(null);
    setSaved({ id: r.id, updatedAt: r.updatedAt ?? null, json: JSON.stringify(now), option: r.option ?? saved.option });
    if (!saved.id) p.onCreated();
    if (!saved.id) window.history.replaceState(null, "", `/admin/bookings/${p.booking.reference}/quote/${r.id}`);
    return r.id;
  }
  const saveDraft = () => startBusy(async () => { await save(); });
  const openPreview = () => {
    if (problems.length) { setShowProblems(true); document.getElementById("quote-problems")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    startBusy(async () => { if (await save()) { setPreview(true); window.scrollTo({ top: 0 }); } });
  };
  const addOption = () => startBusy(async () => {
    const id = await save();
    if (!id) return;
    const r = await copyQuote({ id, as: "option" });
    if (r.id) router.push(`/admin/bookings/${p.booking.reference}/quote/${r.id}`); else setError(r.error ?? "Couldn't copy the quote.");
  });

  if (preview && saved.id)
    return <SendPanel id={saved.id} reference={p.booking.reference} email={p.booking.customer.email} phone={p.booking.customer.phone} emailOn={p.emailOn} canSend={p.me.canSend} isTest={p.booking.is_test}
      option={saved.id ? saved.option : p.start.option} version={p.start.version} drafts={p.drafts.filter((d) => d.id !== saved.id)} warnings={warnings} onBack={() => setPreview(false)}
      offer={customerOffer(i, { ...ctx, reference: p.booking.reference, customerName: p.booking.customer.full_name, requested: p.requested, validUntil: addDays(p.today, i.validDays), sentOn: p.today })} />;

  const chargeFields = (c: ServiceCharge, change: (patch: Partial<ServiceCharge>) => void, name: string) => (
    <div className="mt-1 grid gap-2 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
      <Pick label={`How ${name} is charged`} sr value={c.mode} onChange={(mode: ChargeMode) => change({ mode })} options={CHARGE_MODES} />
      {c.mode === "own_rate" && <Money label={`${name}: hourly rate`} sr suffix="per hour" value={c.rateCents} onChange={(rateCents) => change({ rateCents })} />}
      {c.mode === "moving_rate" && <p className="self-center text-sm text-slate-600">{i.pricing.hourlyCents ? `${formatNZD(i.pricing.hourlyCents)} per hour` : "Enter the moving rate in Price"}</p>}
      {(c.mode === "own_rate" || c.mode === "moving_rate") && <NumBox label={`${name}: estimated hours`} sr suffix="hours" value={c.hours} onChange={(hours) => change({ hours })} />}
      {c.mode === "fixed" && <Money label={`${name}: price`} sr suffix="incl. GST" value={c.cents} onChange={(cents) => change({ cents })} />}
    </div>
  );
  const optional = [...SERVICES.filter((s) => TIMED.includes(s.id)), ...SERVICES.filter((s) => !isStandard(s.id) && !TIMED.includes(s.id))];
  const remove = "rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700";
  const add = "inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue";

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[1fr_340px] lg:pb-0 [&>*]:min-w-0">
      <div className="space-y-5">
        <Card title="Template" icon={FileText}>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" role="radiogroup" aria-label="Quotation template">
            {p.templates.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={t.id === templateId} onClick={() => pickTemplate(t.id)}
                className={`rounded-lg border px-3 py-2 text-left text-sm font-medium ${t.id === templateId ? "border-brand-blue bg-sky-50 text-brand-blue ring-1 ring-brand-blue" : "border-slate-200 text-slate-800 hover:border-slate-300"}`}>{t.name}<span className="block text-xs font-normal text-slate-500">{kindShort(t.kind)}</span></button>
            ))}
          </div>
        </Card>

        <Card title="What the customer asked for" icon={ClipboardList}>
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-slate-500">Requested date and time</dt><dd className="font-semibold">{p.requested}</dd></div>
            <div><dt className="text-slate-500">Load</dt><dd className="font-semibold">{p.booking.volume_m3 ? `About ${p.booking.volume_m3} m³` : "Not given"}</dd></div>
            <div><dt className="text-slate-500">Route</dt><dd className="font-semibold">{p.routeKm ? `About ${Math.round(p.routeKm.km)} km${p.routeKm.estimated ? " (estimated)" : ""}` : "Distance not available"}</dd></div>
          </dl>
          <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-brand-blue">Access, items and notes</summary>
            <div className="mt-2 space-y-2 text-slate-700">
              {p.booking.stops.map((s, n) => <p key={n}><strong>{s.kind === "pickup" ? "Collection" : s.kind === "dropoff" ? "Delivery" : "Address"}:</strong> {s.address}{s.property_type ? `, ${s.property_type}` : ""}{s.stairs && s.stairs !== "None" ? `, stairs: ${s.stairs}${s.lift ? " with a lift" : ""}` : ""}{s.flags?.length ? ` (${s.flags.join(", ")})` : ""}</p>)}
              {p.booking.items.length > 0 && <p><strong>Items:</strong> {p.booking.items.map((x) => `${x.quantity} × ${x.name}`).join(", ")}</p>}
              {p.booking.notes && <p className="whitespace-pre-wrap"><strong>Notes:</strong> {p.booking.notes}</p>}
              {p.booking.high_value_items && <p className="whitespace-pre-wrap"><strong>High-value items:</strong> {p.booking.high_value_items}</p>}
            </div></details>
        </Card>

        <Card title="Addresses" icon={MapPin}>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextBox label={labour ? "Job address" : "Collection address"} value={i.pickup} onChange={(pickup) => set({ pickup })} />
            {!labour && <TextBox label="Delivery address" value={i.delivery} onChange={(delivery) => set({ delivery })} />}
            <TextBox label="Customer's first name" value={i.customerFirstName} max={60} onChange={(customerFirstName) => set({ customerFirstName })} />
            <TextBox label="Name for this option (optional)" value={i.title} max={80} placeholder="e.g. Three movers, weekday" onChange={(title) => set({ title })} />
          </div>
        </Card>

        <Card title="Truck and team" icon={Truck}>
          <div className="space-y-4">
            {!labour && <>
              <fieldset><legend className={lab}>Service</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">{([["dedicated", "Dedicated truck"], ["shared", "Shared load"]] as const).map(([id, l]) => (
                  <label key={id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${i.load === id ? "border-brand-blue bg-sky-50" : "border-slate-200"}`}><input type="radio" name="load" checked={i.load === id} onChange={() => set({ load: id, reservedM3: id === "shared" ? i.reservedM3 ?? p.booking.volume_m3 : i.reservedM3 })} className="h-4 w-4 accent-brand-blue" />{l}</label>))}</div></fieldset>
              {i.vehicles.map((v, n) => {
                const change = (patch: Partial<typeof v>) => set({ vehicles: i.vehicles.map((x, m) => (m === n ? { ...x, ...patch } : x)) });
                const real = p.fleet.find((f) => f.id === v.vehicleId);
                const changed = real && (Number(real.capacity_m3) !== v.capacityM3 || real.tail_lift !== v.tailLift);
                return (
                  <fieldset key={n} className="rounded-lg border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold">Truck{i.vehicles.length > 1 ? ` ${n + 1}` : ""}</legend>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.6fr_1fr_0.7fr_auto] sm:items-end">
                      <label className={`${lab} col-span-2 sm:col-span-1`}>Truck<select value={v.vehicleId ?? ""} onChange={(e) => { const f = p.fleet.find((x) => x.id === e.target.value); change(f ? { ...fromFleet(f), qty: 1 } : { vehicleId: null, name: "Other truck" }); }} className={`${field} mt-1`}>
                        {p.fleet.map((f) => <option key={f.id} value={f.id}>{f.name}{f.capacity_m3 ? `, ${Number(f.capacity_m3)} m³` : ""}{f.tail_lift ? ", tail lift" : ""}</option>)}<option value="">Other truck (hired or partner)</option></select></label>
                      <NumBox label="Size" suffix="m³" value={v.capacityM3} onChange={(capacityM3) => change({ capacityM3 })} />
                      <NumBox label="How many" whole disabled={!!v.vehicleId} value={v.qty} onChange={(x) => change({ qty: Math.min(Math.max(x ?? 1, 1), 10) })} />
                      <button type="button" aria-label="Remove this truck" onClick={() => set({ vehicles: i.vehicles.filter((_, m) => m !== n) })} className={remove}><Trash2 aria-hidden className="h-4 w-4" /></button>
                    </div>
                    <Tick label="Hydraulic tail lift" hint="Only mentioned to the customer when ticked." checked={v.tailLift} onChange={(tailLift) => change({ tailLift })} />
                    {v.equipment && <p className="text-xs text-slate-600">On board: {v.equipment}</p>}
                    {changed && <p className="text-xs font-medium text-amber-800">Changed for this quote only. The truck&apos;s own details stay the same.</p>}
                  </fieldset>
                );
              })}
              {i.vehicles.length < 6 && <button type="button" className={add} onClick={() => { const f = p.fleet.find((x) => !i.vehicles.some((v) => v.vehicleId === x.id)); set({ vehicles: [...i.vehicles, f ? fromFleet(f) : { vehicleId: null, name: "Other truck", type: "Truck", capacityM3: null, tailLift: false, equipment: "", qty: 1 }] }); }}><Plus aria-hidden className="h-4 w-4" />Add {i.vehicles.length ? "another" : "a"} truck</button>}
            </>}
            <div className="grid grid-cols-2 gap-3">
              <NumBox label={labour ? "Helpers" : "Movers"} whole value={i.movers} onChange={(v) => setMovers(Math.min(v ?? 0, 20))} />
              {!labour && (i.load === "shared" || i.kind === "long_distance") && <NumBox label="Reserved truck space" suffix="m³" value={i.reservedM3} onChange={(reservedM3) => set({ reservedM3 })} />}
            </div>
          </div>
        </Card>

        <Card title="Price, including GST" icon={DollarSign}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pricing">{([["hourly", "Hourly rate"], ["fixed", "Fixed price"]] as const).map(([id, l]) => (
              <button key={id} type="button" role="radio" aria-checked={i.pricing.mode === id} onClick={() => price({ mode: id })} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${i.pricing.mode === id ? "border-brand-blue bg-brand-blue text-white" : "border-slate-300 text-slate-700"}`}>{l}</button>))}</div>
            {hourly ? <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Money label="Moving hourly rate" value={i.pricing.hourlyCents} onChange={(hourlyCents) => price({ hourlyCents })} hint="For the whole team" />
                <NumBox label="Minimum hours" value={i.pricing.minimumHours} onChange={(minimumHours) => price({ minimumHours })} />
                <NumBox label="Estimated hours" value={i.pricing.estimatedHours} onChange={(estimatedHours) => price({ estimatedHours })} />
                <Money label="Travel or call-out fee" value={i.pricing.travelCents} onChange={(travelCents) => price({ travelCents })} />
                {!!i.pricing.travelCents && <TextBox label="Call it" value={i.pricing.travelLabel} max={80} onChange={(travelLabel) => price({ travelLabel })} />}
              </div>
              <Tick label="Charge from yard to yard" hint="The customer is told the clock runs from our yard and back." checked={i.pricing.yardToYard} onChange={(yardToYard) => price({ yardToYard })} />
              {i.pricing.yardToYard && <div className="max-w-60"><NumBox label="Yard travel to add to the estimate" suffix="min" whole value={i.pricing.yardMinutes} onChange={(v) => price({ yardMinutes: Math.min(v ?? 0, 600) })} hint="Leave at 0 if the hours already include it." /></div>}
            </> : <div className="grid gap-3 sm:grid-cols-2">
              <Money label="Total fixed price" value={i.pricing.fixedCents} onChange={(fixedCents) => price({ fixedCents })} hint={p.booking.price.cents != null && p.booking.price.provisional ? `The website's own estimate was ${formatNZD(p.booking.price.cents)}, not yet checked.` : undefined} />
              <Money label="Moving hourly rate (for hourly extras)" value={i.pricing.hourlyCents} onChange={(hourlyCents) => price({ hourlyCents })} hint="Only used if a service below is charged at it." />
            </div>}
            <div><p className={lab}>Additional charges</p>
              <div className="mt-1 space-y-2">{i.pricing.charges.map((c, n) => {
                const change = (patch: Partial<typeof c>) => price({ charges: i.pricing.charges.map((x, m) => (m === n ? { ...x, ...patch } : x)) });
                return <div key={n} className="grid grid-cols-[1fr_7.5rem_auto] items-center gap-2"><input aria-label="Charge name" value={c.label} maxLength={120} placeholder="e.g. Ferry crossing" onChange={(e) => change({ label: e.target.value })} className={field} /><Money label="Charge amount" sr value={c.cents} onChange={(cents) => change({ cents })} /><button type="button" aria-label="Remove this charge" className={remove} onClick={() => price({ charges: i.pricing.charges.filter((_, m) => m !== n) })}><Trash2 aria-hidden className="h-4 w-4" /></button></div>;
              })}<button type="button" className={add} onClick={() => price({ charges: [...i.pricing.charges, { label: "", cents: null }] })}><Plus aria-hidden className="h-4 w-4" />Add a charge</button></div></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Pick label="Discount" value={i.pricing.discount.type} onChange={(type) => price({ discount: { ...i.pricing.discount, type, value: 0 } })} options={[{ id: "none", label: "None" }, { id: "amount", label: "Dollars off" }, { id: "percent", label: "Percent off" }]} />
              {i.pricing.discount.type === "amount" && <Money label="Amount off" value={i.pricing.discount.value || null} onChange={(v) => price({ discount: { ...i.pricing.discount, value: v ?? 0 } })} />}
              {i.pricing.discount.type === "percent" && <NumBox label="Percent off" suffix="%" value={i.pricing.discount.value || null} onChange={(v) => price({ discount: { ...i.pricing.discount, value: Math.min(v ?? 0, 100) } })} />}
              {i.pricing.discount.type !== "none" && <TextBox label="Call it" value={i.pricing.discount.label} max={80} onChange={(label) => price({ discount: { ...i.pricing.discount, label } })} />}
            </div>
          </div>
        </Card>

        <Card title="Services" icon={ListChecks}>
          <p className="text-sm font-semibold text-slate-900">Standard moving services</p>
          <div className="mt-1 grid gap-x-4 sm:grid-cols-2">{SERVICES.filter((s) => isStandard(s.id)).map((s) => <Tick key={s.id} label={s.label} checked={!!i.services[s.id]?.on} onChange={(on) => service(s.id, { on, mode: "included" })} />)}</div>
          <p className="mt-4 text-sm font-semibold text-slate-900">Optional services</p>
          <ul className="mt-1 divide-y divide-slate-100">{optional.map((s) => { const c = i.services[s.id] ?? blank; return <li key={s.id} className="py-1.5"><Tick label={s.label} checked={c.on} onChange={(on) => service(s.id, { on })} />{c.on && chargeFields(c, (patch) => service(s.id, patch), s.label)}</li>; })}
            {i.custom.map((c, n) => { const change = (patch: Partial<typeof c>) => set({ custom: i.custom.map((x, m) => (m === n ? { ...x, ...patch } : x)) }); return <li key={`c${n}`} className="py-2"><div className="flex gap-2"><input aria-label="Custom service name" value={c.label} maxLength={160} placeholder="Name of the service" onChange={(e) => change({ label: e.target.value })} className={field} /><button type="button" aria-label="Remove this service" className={remove} onClick={() => set({ custom: i.custom.filter((_, m) => m !== n) })}><Trash2 aria-hidden className="h-4 w-4" /></button></div>{chargeFields(c, change, c.label || "Custom service")}</li>; })}</ul>
          <button type="button" className={`${add} mt-2`} onClick={() => set({ custom: [...i.custom, { ...blank, on: true, mode: "included", label: "" }] })}><Plus aria-hidden className="h-4 w-4" />Add another service</button>
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <Lines label="Also included" value={i.inclusions} onChange={(inclusions) => set({ inclusions })} />
            <Lines label="Not included" value={i.exclusions} onChange={(exclusions) => set({ exclusions })} />
            <Lines label="Special conditions" value={i.conditions} onChange={(conditions) => set({ conditions })} />
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <Tick label={labour ? "Say what equipment we bring" : "Include the equipment statement"} checked={i.showEquipment} onChange={(showEquipment) => set({ showEquipment })} />
            {i.showEquipment && <TextBox label="Equipment wording" rows={3} max={600} value={i.equipmentStatement} onChange={(equipmentStatement) => set({ equipmentStatement })} />}
          </div>
        </Card>

        <Card title="Proposed schedule" icon={CalendarClock}>
          <p className="mb-3 rounded-lg bg-slate-50 p-2 text-sm text-slate-700">Customer asked for <strong>{p.requested}</strong>. What you put here only shows on the quote. It doesn&apos;t change the booking or the calendar.</p>
          <div className="grid grid-cols-2 gap-3">
            <TextBox label={hasDelivery(i.kind) ? "Collection from" : "Moving date"} type="date" value={i.schedule.date} onChange={(date) => when({ date })} />
            <TextBox label={hasDelivery(i.kind) ? "Collection to (optional)" : "Last date (optional)"} type="date" value={i.schedule.dateTo} onChange={(dateTo) => when({ dateTo })} />
            <div className="col-span-2 sm:col-span-1"><Pick label={hasDelivery(i.kind) ? "Collection time" : "Start time"} value={i.schedule.timeMode} onChange={(timeMode) => when({ timeMode })} options={TIME_MODES} /></div>
            {["exact", "estimated", "window"].includes(i.schedule.timeMode) && <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1"><TextBox label={i.schedule.timeMode === "window" ? "From" : "Time"} type="time" value={i.schedule.time} onChange={(time) => when({ time })} />{i.schedule.timeMode === "window" && <TextBox label="To" type="time" value={i.schedule.timeTo} onChange={(timeTo) => when({ timeTo })} />}</div>}
            {hasDelivery(i.kind) && <>
              <TextBox label="Estimated delivery from" type="date" value={i.schedule.deliveryFrom} onChange={(deliveryFrom) => when({ deliveryFrom })} />
              <TextBox label="Delivery to (optional)" type="date" value={i.schedule.deliveryTo} onChange={(deliveryTo) => when({ deliveryTo })} />
              <TextBox label="Delivery window from (optional)" type="time" value={i.schedule.deliveryTime} onChange={(deliveryTime) => when({ deliveryTime })} />
              <TextBox label="Delivery window to" type="time" value={i.schedule.deliveryTimeTo} onChange={(deliveryTimeTo) => when({ deliveryTimeTo })} />
            </>}
          </div>
        </Card>

        <Card title="Deposit and terms" icon={Wallet}>
          <div className="space-y-3">
            <DepositFields value={i.deposit} onChange={(deposit) => set({ deposit })} />
            <TextBox label="Payment terms" rows={2} max={1000} value={i.paymentTerms} onChange={(paymentTerms) => set({ paymentTerms })} />
            <div className="grid grid-cols-2 gap-3"><NumBox label="Valid for" suffix="days" whole value={i.validDays} onChange={(v) => set({ validDays: Math.min(Math.max(v ?? 1, 1), 180) })} /><TextBox label="Signed by" value={i.sender} max={80} placeholder={p.me.name} onChange={(sender) => set({ sender })} /></div>
          </div>
        </Card>

        <Card title="Customer message" icon={FileText}>
          {i.edited ? <>
            <TextBox label="Your edited message" rows={18} max={8000} value={i.edited.text} onChange={(text) => set({ edited: { ...i.edited!, text } })} />
            {msg.stale && <div className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><p className="font-semibold">The quote changed after you edited this message.</p><p>Check the price and details above still match your wording.</p><button type="button" className={`${btn.secondary} mt-2`} onClick={() => set({ edited: { ...i.edited!, base: msg.auto } })}>My wording is still right</button></div>}
            <button type="button" className={`${btn.secondary} mt-2`} onClick={() => { if (window.confirm("Replace your edits with the automatic message?")) set({ edited: null }); }}>Rebuild the message</button>
          </> : <>
            <p className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm text-slate-800">{msg.text}</p>
            <button type="button" className={`${btn.secondary} mt-3`} onClick={() => set({ edited: { text: msg.auto, base: msg.auto } })}>Edit customer message</button>
            <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-brand-blue">Change the template wording for this quote</summary>
              <div className="mt-2"><TextBox label="Wording" rows={16} max={6000} mono value={i.body} onChange={(body) => set({ body })} hint="Words in {{double brackets}} are filled in for you. A line disappears when its detail is empty." /><VariableList /></div></details>
          </>}
        </Card>

        <Card title="Internal note"><TextBox label="Only SAM Office can see this" rows={2} max={2000} value={i.internalNote} placeholder="Costs, margin, things to check" onChange={(internalNote) => set({ internalNote })} /></Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card title={`${optionName(saved.id ? saved.option : p.start.option)}${p.start.version > 1 ? `, version ${p.start.version}` : ""}`} icon={DollarSign}>
          <dl className="space-y-1.5 text-sm">
            {q.lines.map((l, n) => <div key={n} className="flex justify-between gap-3"><dt className="text-slate-600">{l.label}</dt><dd className="shrink-0 font-semibold">{l.cents == null ? "–" : formatNZD(l.cents)}</dd></div>)}
            <div className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-2"><dt className="font-semibold">{hourly ? "Estimated total" : "Total"}</dt><dd className="text-2xl font-bold">{formatNZD(q.totalCents)}</dd></div>
            <div className="flex justify-between text-xs text-slate-500"><dt>GST inside the total</dt><dd>{formatNZD(q.gstCents)}</dd></div>
            {q.extras.map((e) => <div key={e.label} className="flex justify-between gap-3 text-amber-900"><dt>{e.label}, separate</dt><dd className="shrink-0">{e.estimateCents != null ? `about ${formatNZD(e.estimateCents)}` : `${formatNZD(e.rateCents)}/h`}</dd></div>)}
            {i.deposit.required && <div className="flex justify-between"><dt className="text-slate-600">Deposit</dt><dd className="font-semibold">{formatNZD(q.depositCents)}</dd></div>}
          </dl>
          <div className="mt-4 space-y-2">
            <button type="button" disabled={busy} onClick={openPreview} className={`${btn.accent} w-full`}><Eye aria-hidden className="h-4 w-4" />Preview and send</button>
            <button type="button" disabled={busy || (!dirty && !!saved.id)} onClick={saveDraft} className={`${btn.secondary} w-full disabled:opacity-60`}><Save aria-hidden className="h-4 w-4" />{busy ? "Working…" : !dirty && saved.id ? "Draft saved" : "Save as draft"}</button>
            <button type="button" disabled={busy} onClick={addOption} className={`${btn.secondary} w-full`}><Plus aria-hidden className="h-4 w-4" />Save and add another option</button>
          </div>
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">{error}</p>}
        </Card>
        <div id="quote-problems" className="scroll-mt-24 space-y-3" aria-live="polite">
          {problems.length > 0 && <div className={`rounded-xl border p-4 text-sm ${showProblems ? "border-red-200 bg-red-50 text-red-900" : "border-slate-200 bg-white text-slate-700"}`}><p className="font-semibold">To finish before sending</p><ul className="mt-1 list-disc space-y-0.5 pl-5">{problems.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          {warnings.length > 0 && <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle aria-hidden className="h-5 w-5 shrink-0 text-amber-600" /><ul className="space-y-1">{warnings.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        </div>
        <Link href={`/admin/bookings/${p.booking.reference}`} className="block text-center text-sm font-medium text-slate-500 hover:text-brand-blue">Back to the booking</Link>
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden">
        <p className="text-lg font-bold leading-tight">{hourly && !q.totalCents && i.pricing.hourlyCents ? `${formatNZD(i.pricing.hourlyCents)}/h` : formatNZD(q.totalCents)}<span className="block text-xs font-normal text-slate-500">{hourly ? "estimate " : ""}incl. GST</span></p>
        <div className="flex gap-2"><button type="button" disabled={busy || (!dirty && !!saved.id)} onClick={saveDraft} className={`${btn.secondary} disabled:opacity-60`}>{!dirty && saved.id ? "Saved" : "Save"}</button><button type="button" disabled={busy} onClick={openPreview} className={btn.accent}>Preview</button></div>
      </div>
    </div>
  );
}
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

export function VariableList() {
  return <details className="mt-2 text-xs text-slate-600"><summary className="cursor-pointer font-semibold">What you can put in {"{{brackets}}"}</summary><dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2">{Object.entries(VARIABLES).map(([k, v]) => <div key={k}><dt className="font-mono text-slate-800">{`{{${k}}}`}</dt><dd>{v}</dd></div>)}</dl></details>;
}

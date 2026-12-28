"use client";
import { useState, useTransition } from "react";
import { MapPin, Route, Save, ShieldCheck, Truck } from "lucide-react";
import { findBase, saveGeneral, saveInstant, tryRoute, type SettingsResult } from "@/app/admin/(office)/settings/actions";
import { Card, btn } from "@/components/admin/ui";
import type { InstantSettings, QuoteGeneral } from "@/lib/quotes/schema";
import { DepositFields, NumBox, TextBox, Tick } from "./inputs";

function SaveBar({ busy, out, canEdit, onSave }: { busy: boolean; out: SettingsResult; canEdit: boolean; onSave: () => void }) {
  if (!canEdit) return <p className="rounded-lg bg-slate-100 p-3 text-sm">Only the owner or an admin can change this.</p>;
  return <div className="space-y-2"><button type="button" disabled={busy} onClick={onSave} className={`${btn.accent} w-full sm:w-auto disabled:opacity-60`}><Save aria-hidden className="h-4 w-4" />{busy ? "Saving…" : "Save"}</button>
    {out.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">{out.error}</p>}
    {out.ok && <p role="status" className="rounded-lg bg-emerald-50 p-2 text-sm font-medium text-emerald-900">{out.ok}</p>}</div>;
}

export function GeneralForm({ value, canEdit }: { value: QuoteGeneral; canEdit: boolean }) {
  const [g, setG] = useState(value);
  const [out, setOut] = useState<SettingsResult>({});
  const [busy, start] = useTransition();
  const set = (p: Partial<QuoteGeneral>) => { setG({ ...g, ...p }); setOut({}); };
  return (
    <Card title="Used on every quote unless changed" icon={ShieldCheck}>
      <fieldset disabled={!canEdit} className="space-y-4">
        <TextBox label="Standard equipment statement" rows={3} max={600} value={g.equipmentStatement} onChange={(equipmentStatement) => set({ equipmentStatement })} />
        <TextBox label="Equipment statement for labour-only jobs" rows={3} max={600} value={g.labourEquipmentStatement} onChange={(labourEquipmentStatement) => set({ labourEquipmentStatement })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <NumBox label="Quotes are valid for" suffix="days" whole value={g.validDays} onChange={(v) => set({ validDays: Math.max(1, Math.min(v ?? 1, 180)) })} />
          <DepositFields value={g.deposit} onChange={(deposit) => set({ deposit })} />
          <TextBox label="Sender name" max={80} value={g.senderName} placeholder="The person who sends it" onChange={(senderName) => set({ senderName })} />
          <TextBox label="Signature" rows={2} max={300} value={g.signature} onChange={(signature) => set({ signature })} />
        </div>
        <TextBox label="Payment terms" rows={2} max={1000} value={g.paymentTerms} onChange={(paymentTerms) => set({ paymentTerms })} />
        <TextBox label="Payment instructions, when there's a deposit" rows={3} max={1000} value={g.paymentInstructions} onChange={(paymentInstructions) => set({ paymentInstructions })} />
        <TextBox label="Text message" rows={2} max={300} value={g.smsText} onChange={(smsText) => set({ smsText })} hint="{name} is the customer's first name and {link} is their private quote link." />
        <Tick label="Office staff can approve and send quotes" hint="Untick so only the owner and admins can. Office staff can still prepare drafts." checked={g.officeCanSend} onChange={(officeCanSend) => set({ officeCanSend })} />
      </fieldset>
      <div className="mt-4"><SaveBar busy={busy} out={out} canEdit={canEdit} onSave={() => start(async () => setOut(await saveGeneral(g)))} /></div>
    </Card>
  );
}

const MOVES = [["fixed", "Fixed price quotes"], ["hourly", "Hourly moves"], ["helpers", "Helper hire"]] as const;
const REVIEW: [keyof InstantSettings["review"], string, string][] = [
  ["outsideTowns", "A town we know is outside Christchurch", "Works from the suburb and town names, even when the distance can't be measured."],
  ["unmeasured", "The distance can't be measured", "For example when Google can't find the address."],
  ["sameDay", "Same-day or urgent moves", ""], ["access", "Stairs, long walks or difficult parking", ""],
  ["heavy", "Heavy or special items", ""], ["highValue", "High-value items", ""], ["unknownItems", "Items without measurements", ""],
];
export function InstantForm({ value, types, canEdit }: { value: InstantSettings; types: string[]; canEdit: boolean }) {
  const [s, setS] = useState(value);
  const [out, setOut] = useState<SettingsResult>({});
  const [found, setFound] = useState("");
  const [busy, start] = useTransition();
  const set = (p: Partial<InstantSettings>) => { setS({ ...s, ...p }); setOut({}); };
  const toggle = <T extends string>(list: T[], x: T, on: boolean) => (on ? [...list, x] : list.filter((y) => y !== x));
  const moved = s.baseAddress !== value.baseAddress && s.baseLat === value.baseLat && s.baseLng === value.baseLng;
  return (
    <div className="space-y-6">
      <fieldset disabled={!canEdit} className="min-w-0 space-y-6">
        <Card><Tick label={<span className="text-base font-semibold">Show instant prices on the website</span>} hint="When this is off, every request comes to you without a price, ready for a quote offer." checked={s.enabled} onChange={(enabled) => set({ enabled })} /></Card>
        <Card title="Instant quote area" icon={MapPin}><div className="space-y-4">
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]"><TextBox label="Base location" max={200} value={s.baseAddress} onChange={(baseAddress) => { set({ baseAddress }); setFound(""); }} />
            <button type="button" disabled={busy} className={btn.secondary} onClick={() => start(async () => { const r = await findBase(s.baseAddress); if (r.lat != null && r.lng != null) { set({ baseLat: r.lat, baseLng: r.lng }); setFound("Found."); } else setFound(r.error ?? "Couldn't find it."); })}>Find on map</button></div>
          {found && <p role="status" className="text-sm font-medium text-slate-700">{found}</p>}
          {moved && !found && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">Press Find on map so the distances use the new address.</p>}
          <details className="text-sm"><summary className="cursor-pointer font-semibold text-brand-blue">Map position</summary><div className="mt-2 grid grid-cols-2 gap-3">
            <TextBox label="Latitude" type="number" value={String(s.baseLat)} onChange={(v) => set({ baseLat: Number(v) })} /><TextBox label="Longitude" type="number" value={String(s.baseLng)} onChange={(v) => set({ baseLng: Number(v) })} /></div>
            <a className="mt-2 inline-block font-semibold text-brand-blue underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${s.baseLat},${s.baseLng}`}>See it on Google Maps</a></details>
          <div className="grid gap-3 sm:grid-cols-2">
            <NumBox label="Service radius" suffix="km" value={s.radiusKm} onChange={(v) => set({ radiusKm: v ?? 0 })} hint="Straight line from the base. Every pickup and drop-off must be inside it." />
            <NumBox label="Longest drive between addresses" suffix="km" value={s.maxDriveKm} onChange={(v) => set({ maxDriveKm: v ?? 0 })} />
          </div>
        </div></Card>
        <Card title="What can be priced instantly" icon={Truck}><div className="grid gap-4 sm:grid-cols-2">
          <div><p className="text-sm font-semibold">Types of move</p>{MOVES.map(([id, l]) => <Tick key={id} label={l} checked={s.moveTypes.includes(id)} onChange={(on) => set({ moveTypes: toggle(s.moveTypes, id, on) })} />)}</div>
          <div><p className="text-sm font-semibold">Types of truck</p>{types.length === 0 && <p className="text-sm text-slate-600">No trucks yet.</p>}{types.map((x) => <Tick key={x} label={x} checked={s.vehicleTypes.includes(x)} onChange={(on) => set({ vehicleTypes: toggle(s.vehicleTypes, x, on) })} />)}<p className="mt-1 text-xs text-slate-500">Leave all unticked to allow any truck. Types come from Team and trucks.</p></div>
        </div></Card>
        <Card title="Always check these by hand"><div className="space-y-1">
          {REVIEW.map(([id, l, hint]) => <Tick key={id} label={l} hint={hint || undefined} checked={!!s.review[id]} onChange={(on) => set({ review: { ...s.review, [id]: on } })} />)}
          <Tick label="Loads over a set size" checked={s.review.maxVolumeM3 != null} onChange={(on) => set({ review: { ...s.review, maxVolumeM3: on ? 40 : null } })} />
          {s.review.maxVolumeM3 != null && <div className="max-w-48 pl-7"><NumBox label="Over" suffix="m³" value={s.review.maxVolumeM3} onChange={(v) => set({ review: { ...s.review, maxVolumeM3: v ?? 0 } })} /></div>}
        </div></Card>
      </fieldset>
      <SaveBar busy={busy} out={out} canEdit={canEdit} onSave={() => start(async () => setOut(await saveInstant(s)))} />
      <RouteCheck />
    </div>
  );
}
function RouteCheck() {
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [r, setR] = useState<Awaited<ReturnType<typeof tryRoute>> | null>(null);
  const [busy, start] = useTransition();
  return (
    <Card title="Try a route" icon={Route}><div className="space-y-3">
      <p className="text-sm text-slate-600">Checks two addresses against the saved settings, the same way the website does for an hourly move.</p>
      <div className="grid gap-3 sm:grid-cols-2"><TextBox label="Pickup" value={from} onChange={setFrom} /><TextBox label="Drop-off" value={to} onChange={setTo} /></div>
      <button type="button" disabled={busy || from.trim().length < 3 || to.trim().length < 3} onClick={() => start(async () => setR(await tryRoute(from, to)))} className={`${btn.secondary} disabled:opacity-60`}>{busy ? "Checking…" : "Check"}</button>
      {r && <div role="status" className={`rounded-lg p-3 text-sm ${r.instant ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}><p className="font-semibold">{r.instant ? "Gets an instant price" : "Goes to a manual quote"}</p>{r.reasons.map((x) => <p key={x}>{x}</p>)}<p className="mt-1">{r.km}</p></div>}
    </div></Card>
  );
}

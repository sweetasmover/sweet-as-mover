"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Archive, ArchiveRestore, Copy, Eye, FileText, ListChecks, Save, Settings2 } from "lucide-react";
import { duplicateTemplate, saveTemplate, setTemplateActive, type SettingsResult } from "@/app/admin/(office)/settings/actions";
import { Card, btn } from "@/components/admin/ui";
import { CHARGE_MODES, KINDS, SERVICES, TIME_MODES, type ServiceId } from "@/lib/quotes/catalogue";
import { DEFAULT_TEMPLATES } from "@/lib/quotes/defaults";
import { checkWording, finalMessage } from "@/lib/quotes/message";
import { sampleInput } from "@/lib/quotes/sample";
import type { QuoteGeneral, TemplateContent } from "@/lib/quotes/schema";
import { DepositFields, Lines, NumBox, Pick, TextBox, Tick } from "./inputs";
import { VariableList } from "./QuoteBuilder";

export function TemplateEditor({ t, general, staffName, canEdit }: { t: { id: string | null; updatedAt: string | null; isDefault: boolean; active: boolean; content: TemplateContent }; general: QuoteGeneral; staffName: string; canEdit: boolean }) {
  const router = useRouter();
  const [c, setC] = useState(t.content);
  const [isDefault, setDefault] = useState(t.isDefault);
  const [out, setOut] = useState<SettingsResult>({});
  const [busy, start] = useTransition();
  const set = (p: Partial<TemplateContent>) => setC((x) => ({ ...x, ...p }));
  const sample = useMemo(() => { try { return finalMessage(sampleInput(c, general), { staffName: general.senderName || staffName, paymentInstructions: general.paymentInstructions }).text; } catch { return ""; } }, [c, general, staffName]);
  const wrong = checkWording(c.body);
  const service = (id: ServiceId, mode: TemplateContent["services"][ServiceId]) => { const s = { ...c.services }; if (mode) s[id] = mode; else delete s[id]; set({ services: s }); };
  const save = () => start(async () => {
    const r = await saveTemplate({ id: t.id, updatedAt: t.updatedAt, isDefault, content: c });
    setOut(r);
    if (r.ok) { if (t.id) router.refresh(); else router.replace(`/admin/settings/quote-templates/${r.id}`); }
  });
  const standard = DEFAULT_TEMPLATES.find((x) => x.kind === c.kind);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] [&>*]:min-w-0">
      <fieldset disabled={!canEdit} className="min-w-0 space-y-6">
        <Card title="Template" icon={Settings2}><div className="grid gap-3 sm:grid-cols-2">
          <TextBox label="Name" max={80} value={c.name} onChange={(name) => set({ name })} />
          <Pick label="Type of move" value={c.kind} onChange={(kind) => set({ kind })} options={KINDS} />
          <Pick label="Price" value={c.pricingMode} onChange={(pricingMode) => set({ pricingMode })} options={[{ id: "hourly", label: "Hourly rate" }, { id: "fixed", label: "Fixed price" }]} />
          <Pick label="Truck" value={c.load} onChange={(load) => set({ load })} options={[{ id: "dedicated", label: "Dedicated truck" }, { id: "shared", label: "Shared load" }]} />
          <Pick label="Start time shown as" value={c.timeMode} onChange={(timeMode) => set({ timeMode })} options={TIME_MODES} />
          <div className="self-end"><Tick label="Use as the default for this type of move" checked={isDefault} disabled={!t.active} onChange={setDefault} /></div>
        </div></Card>
        <Card title="Wording" icon={FileText}>
          <TextBox label="Message to the customer" rows={22} max={6000} mono value={c.body} onChange={(body) => set({ body })} hint="Words in {{double brackets}} are filled in for you. A line disappears when its detail is empty." />
          {wrong.length > 0 && <ul className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{wrong.map((w) => <li key={w}>{w}</li>)}</ul>}
          <VariableList />
          {standard && standard.body !== c.body && canEdit && <button type="button" className="mt-3 text-sm font-semibold text-brand-blue underline" onClick={() => { if (window.confirm("Put the original wording back?")) set({ body: standard.body }); }}>Use the original wording</button>}
        </Card>
        <Card title="Services ticked to start with" icon={ListChecks}>
          <ul className="divide-y divide-slate-100">{SERVICES.map((s) => { const m = c.services[s.id]; return (
            <li key={s.id} className="grid items-center gap-x-3 py-1.5 sm:grid-cols-[1fr_250px]"><Tick label={s.label} checked={!!m} onChange={(on) => service(s.id, on ? "included" : undefined)} />{m && <Pick sr label={`How ${s.label} is charged`} value={m} onChange={(v) => service(s.id, v)} options={CHARGE_MODES} />}</li>); })}</ul>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><Lines label="Not included" value={c.exclusions} onChange={(exclusions) => set({ exclusions })} /><Lines label="Special conditions" value={c.conditions} onChange={(conditions) => set({ conditions })} /></div>
        </Card>
        <Card title="Different from the usual settings"><div className="space-y-4">
          <TextBox label="Equipment statement for this template" rows={3} max={600} value={c.equipmentStatement} placeholder={c.kind === "labour" ? general.labourEquipmentStatement : general.equipmentStatement} onChange={(equipmentStatement) => set({ equipmentStatement })} hint="Leave empty to use the standard one." />
          <Tick label="Use its own deposit" checked={!!c.deposit} onChange={(on) => set({ deposit: on ? { ...general.deposit } : null })} />
          {c.deposit && <DepositFields value={c.deposit} onChange={(deposit) => set({ deposit })} />}
          <Tick label="Use its own validity" checked={c.validDays != null} onChange={(on) => set({ validDays: on ? general.validDays : null })} />
          {c.validDays != null && <div className="max-w-40"><NumBox label="Valid for" suffix="days" whole value={c.validDays} onChange={(v) => set({ validDays: Math.max(1, Math.min(v ?? 1, 180)) })} /></div>}
        </div></Card>
      </fieldset>
      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        {canEdit ? <Card><div className="space-y-2">
          <button type="button" disabled={busy || wrong.length > 0} onClick={save} className={`${btn.accent} w-full disabled:opacity-60`}><Save aria-hidden className="h-4 w-4" />{busy ? "Saving…" : t.id ? "Save template" : "Create template"}</button>
          {t.id && <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} className={btn.secondary} onClick={() => start(async () => { const r = await duplicateTemplate(t.id!); if (r.id) router.push(`/admin/settings/quote-templates/${r.id}`); else setOut(r); })}><Copy aria-hidden className="h-4 w-4" />Duplicate</button>
            <button type="button" disabled={busy} className={btn.secondary} onClick={() => start(async () => { const r = await setTemplateActive(t.id!, !t.active); setOut(r); router.refresh(); })}>{t.active ? <><Archive aria-hidden className="h-4 w-4" />Archive</> : <><ArchiveRestore aria-hidden className="h-4 w-4" />Use again</>}</button></div>}
          {out.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">{out.error}</p>}
          {out.ok && <p role="status" className="rounded-lg bg-emerald-50 p-2 text-sm font-medium text-emerald-900">{out.ok}</p>}
        </div></Card> : <p className="rounded-lg bg-slate-100 p-3 text-sm">Only the owner or an admin can change templates.</p>}
        <Card title="Preview with made-up details" icon={Eye}><p className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap break-words text-sm">{sample}</p></Card>
      </aside>
    </div>
  );
}

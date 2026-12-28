"use client";
import { useState } from "react";
import { field } from "@/components/admin/ui";

export const lab = "block text-sm font-medium text-slate-700";
const parse = (s: string, scale: number) => { const n = Number(s.replace(/[$,\s]/g, "")); return s.trim() === "" || !Number.isFinite(n) || n < 0 ? null : Math.round(n * scale * 100) / 100; };
const show = (v: number | null, scale: number) => (v == null ? "" : scale === 100 && v % 100 ? (v / 100).toFixed(2) : String(v / scale));

/** A number box that keeps what's typed ("12.") while passing on the number. Money is held in cents (scale 100). */
export function NumBox({ label, value, onChange, scale = 1, prefix, suffix, hint, disabled, whole, sr }: {
  label: string; value: number | null; onChange: (v: number | null) => void; scale?: number; prefix?: string; suffix?: string; hint?: string; disabled?: boolean; whole?: boolean; sr?: boolean;
}) {
  const [typed, setTyped] = useState(() => show(value, scale));
  const text = parse(typed, scale) === value ? typed : show(value, scale);
  return (
    <label className={lab}>
      <span className={sr ? "sr-only" : ""}>{label}</span>
      <span className={`relative block ${sr ? "" : "mt-1"}`}>
        {prefix && <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{prefix}</span>}
        <input inputMode={whole ? "numeric" : "decimal"} value={text} disabled={disabled} onChange={(e) => { setTyped(e.target.value); const v = parse(e.target.value, scale); onChange(v == null ? null : whole || scale === 100 ? Math.round(v) : v); }}
          className={`${field} ${prefix ? "pl-7" : ""} ${suffix ? "pr-14" : ""} disabled:bg-slate-100`} />
        {suffix && <span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}
export const Money = (p: Omit<Parameters<typeof NumBox>[0], "scale" | "prefix">) => <NumBox {...p} scale={100} prefix="$" />;
export function TextBox({ label, value, onChange, rows, max = 300, hint, placeholder, mono, type }: { label: string; value: string; onChange: (v: string) => void; rows?: number; max?: number; hint?: string; placeholder?: string; mono?: boolean; type?: string }) {
  const cls = `${field} mt-1 ${mono ? "font-mono text-xs leading-5" : ""}`;
  return <label className={lab}>{label}{rows ? <textarea rows={rows} maxLength={max} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cls} /> : <input type={type} maxLength={type ? undefined : max} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cls} />}
    {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}</label>;
}
export function Pick<T extends string>({ label, value, onChange, options, sr }: { label: string; value: T; onChange: (v: T) => void; options: readonly { id: T; label: string }[]; sr?: boolean }) {
  return <label className={lab}><span className={sr ? "sr-only" : ""}>{label}</span><select value={value} onChange={(e) => onChange(e.target.value as T)} className={`${field} ${sr ? "" : "mt-1"}`}>{options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>;
}
export function Tick({ label, checked, onChange, hint, disabled }: { label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return <label className={`flex min-h-9 items-start gap-2.5 py-1 text-sm text-slate-800 ${disabled ? "opacity-60" : "cursor-pointer"}`}><input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-blue" /><span><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-slate-500">{hint}</span>}</span></label>;
}
/** One item per line. */
export function Lines({ label, value, onChange, placeholder }: { label: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [typed, setTyped] = useState(() => value.join("\n"));
  const split = (s: string) => s.split("\n").map((x) => x.trim().slice(0, 300)).filter(Boolean).slice(0, 20);
  const text = JSON.stringify(split(typed)) === JSON.stringify(value) ? typed : value.join("\n");
  return <label className={lab}>{label}<textarea rows={2} value={text} placeholder={placeholder} onChange={(e) => { setTyped(e.target.value); onChange(split(e.target.value)); }} className={`${field} mt-1`} /><span className="mt-1 block text-xs font-normal text-slate-500">One per line.</span></label>;
}
export function DepositFields({ value, onChange }: { value: { required: boolean; mode: "percent" | "amount"; percent: number; cents: number | null }; onChange: (v: { required: boolean; mode: "percent" | "amount"; percent: number; cents: number | null }) => void }) {
  return (
    <div className="space-y-2">
      <Tick label="Ask for a deposit" checked={value.required} onChange={(required) => onChange({ ...value, required })} />
      {value.required && <div className="grid grid-cols-2 gap-3">
        <Pick label="Deposit type" value={value.mode} onChange={(mode) => onChange({ ...value, mode })} options={[{ id: "percent", label: "Percent of the total" }, { id: "amount", label: "Set amount" }]} />
        {value.mode === "percent" ? <NumBox label="Percent" suffix="%" whole value={value.percent} onChange={(v) => onChange({ ...value, percent: Math.min(v ?? 0, 100) })} /> : <Money label="Amount (incl. GST)" value={value.cents} onChange={(cents) => onChange({ ...value, cents })} />}
      </div>}
    </div>
  );
}

"use client";
import { useId } from "react";

export function Section({ title, step, children }: { title: string; step?: number; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-neutral-200 bg-white p-5 md:p-6">
      <h2 className="flex items-center gap-3 text-xl font-black">
        {step != null && (
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-yellow text-base">{step}</span>
        )}
        {title}
      </h2>
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

export function Counter({ label, value, min, max, onChange, hint }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <p id={id} className="font-semibold">{label}</p>
      {hint && <p className="text-sm text-neutral-600">{hint}</p>}
      <div className="mt-2 flex items-center gap-3" role="group" aria-labelledby={id}>
        <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}
          className="h-12 w-12 rounded-full border-2 border-brand-blue text-2xl font-bold text-brand-blue disabled:opacity-30">−</button>
        <output aria-live="polite" className="w-10 text-center text-2xl font-black">{value}</output>
        <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}
          className="h-12 w-12 rounded-full border-2 border-brand-blue text-2xl font-bold text-brand-blue disabled:opacity-30">+</button>
      </div>
    </div>
  );
}

export function HoursPicker({ label, value, min, step, onChange, hint }: {
  label: string; value: number; min: number; step: number; onChange: (v: number) => void; hint?: string;
}) {
  const id = useId();
  const fmt = (h: number) => (Number.isInteger(h) ? `${h}` : h.toFixed(2).replace(/0$/, ""));
  return (
    <div>
      <p id={id} className="font-semibold">{label}</p>
      {hint && <p className="text-sm text-neutral-600">{hint}</p>}
      <div className="mt-2 flex items-center gap-3" role="group" aria-labelledby={id}>
        <button type="button" aria-label="Less time" disabled={value <= min} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}
          className="h-12 w-12 rounded-full border-2 border-brand-blue text-2xl font-bold text-brand-blue disabled:opacity-30">−</button>
        <output aria-live="polite" className="min-w-20 text-center text-2xl font-black">{fmt(value)} h</output>
        <button type="button" aria-label="More time" onClick={() => onChange(+(value + step).toFixed(2))}
          className="h-12 w-12 rounded-full border-2 border-brand-blue text-2xl font-bold text-brand-blue">+</button>
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-6 w-6 shrink-0 accent-brand-blue" />
      <span>
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-sm text-neutral-600">{hint}</span>}
      </span>
    </label>
  );
}

export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string; hint?: string }[]; onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={String(o.value)}
            className={`flex cursor-pointer flex-col rounded-xl border-2 px-4 py-3 ${value === o.value ? "border-brand-blue bg-blue-50" : "border-neutral-200"}`}>
            <span className="flex items-center gap-2">
              <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="h-5 w-5 accent-brand-blue" />
              <span className="font-semibold">{o.label}</span>
            </span>
            {o.hint && <span className="ml-7 text-sm text-neutral-600">{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function TextField({ label, value, onChange, type = "text", required, error, autoComplete, hint, multiline, inputMode, min }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; error?: string;
  autoComplete?: string; hint?: string; multiline?: boolean; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; min?: string;
}) {
  const id = useId();
  const cls = `mt-1 block w-full rounded-xl border-2 px-4 py-3 text-base ${error ? "border-red-600" : "border-neutral-300"} focus:border-brand-blue`;
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label} {required ? <span className="text-red-700" aria-hidden>*</span> : <span className="font-normal text-neutral-500">(optional)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="text-sm text-neutral-600">{hint}</p>}
      {multiline ? (
        <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={3} className={cls}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} />
      ) : (
        <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required}
          autoComplete={autoComplete} inputMode={inputMode} min={min} className={cls}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} />
      )}
      {error && <p id={`${id}-err`} className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}

export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full rounded-xl border-2 border-neutral-300 bg-white px-4 py-3 text-base">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}

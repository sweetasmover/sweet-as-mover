"use client";
import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";

const newSession = () => crypto.randomUUID();

/**
 * Address box with NZ suggestions as you type (see /api/address). Customers can always type an address
 * by hand; when suggestions are switched off it behaves like a normal text box.
 */
export function AddressField({ label, value, onChange, error, hint = "Start typing and pick your address from the list.", compact }: {
  label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string;
  compact?: boolean; // optional field with no visible hint (home page)
}) {
  const id = useId();
  const [items, setItems] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [off, setOff] = useState(false);
  const typed = useRef(false); // only look up what the customer typed, not a picked or restored address
  const session = useRef<string | null>(null);

  useEffect(() => {
    const q = value.trim();
    if (off || !typed.current || q.length < 3) { setItems([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        session.current ??= newSession();
        const r = await fetch(`/api/address?q=${encodeURIComponent(q)}&s=${session.current}`, { signal: ctrl.signal });
        const d = (await r.json()) as { off?: boolean; suggestions: string[] };
        if (d.off) setOff(true);
        setItems(d.suggestions ?? []);
        setActive(-1);
        setOpen(true);
      } catch { /* aborted or offline: keep typing by hand */ }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [value, off]);

  const pick = (s: string) => {
    typed.current = false;
    session.current = null; // a picked address ends the Google billing session
    onChange(s);
    setItems([]);
    setOpen(false);
  };

  const showList = open && items.length > 0;
  const listId = `${id}-list`;
  const border = error ? "border-red-600" : "border-neutral-300";

  return (
    <div className="relative">
      <label htmlFor={id} className="font-semibold">{label}{!compact && <> <span className="text-red-700" aria-hidden>*</span></>}</label>
      <p id={`${id}-hint`} className={compact ? "sr-only" : "text-sm text-neutral-600"}>{off ? "Type the full address, including suburb." : hint}</p>
      <div className="relative mt-1">
        <MapPin aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-blue" />
        <input id={id} type="text" value={value} required={!compact} autoComplete="off" spellCheck={false}
          placeholder={compact ? "Street address and suburb" : "e.g. 12 Riccarton Road, Riccarton, Christchurch"}
          role="combobox" aria-autocomplete="list" aria-expanded={showList} aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : `${id}-hint`}
          onChange={(e) => { typed.current = true; onChange(e.target.value); }}
          onFocus={() => items.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!showList) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
            else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(items[active]); }
            else if (e.key === "Escape") setOpen(false);
          }}
          className={`block w-full rounded-xl border-2 py-3 pl-10 pr-4 text-base placeholder:text-neutral-400 ${border} focus:border-brand-blue`} />
      </div>
      {showList && (
        <ul id={listId} role="listbox" aria-label="Address suggestions"
          className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border-2 border-neutral-200 bg-white shadow-lg">
          {items.map((s, i) => {
            const [first, ...rest] = s.split(", ");
            return (
              <li key={s} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
                onMouseDown={(e) => { e.preventDefault(); pick(s); }} onMouseEnter={() => setActive(i)}
                className={`flex min-h-11 cursor-pointer items-start gap-2 px-4 py-2.5 ${i === active ? "bg-blue-50" : ""}`}>
                <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                <span><span className="font-semibold">{first}</span>{rest.length > 0 && <span className="block text-sm text-neutral-600">{rest.join(", ")}</span>}</span>
              </li>
            );
          })}
          <li aria-hidden className="border-t border-neutral-100 px-4 py-1.5 text-right text-xs text-neutral-400">Powered by Google</li>
        </ul>
      )}
      {error && <p id={`${id}-err`} className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}

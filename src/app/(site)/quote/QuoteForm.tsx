"use client";
import { useMemo, useState } from "react";
import { fixedEstimate, longDistance } from "@/lib/pricing";
import { useCoverage } from "@/lib/useCoverage";
import { formatNZD } from "@/lib/settings";
import { usePricing } from "@/components/PricingProvider";
import { todayNZ } from "@/lib/dates";
import { catalog, customM3, itemCount, rooms, searchCatalog, totalVolume, type CustomItem } from "@/lib/inventory";
import { usePersistentState } from "@/lib/usePersistentState";
import { QUOTE_DRAFT_KEY } from "@/lib/quoteDraft";
import { Section, TextField, Toggle } from "@/components/form/Fields";
import { ContactFields, emptyContact, validateContact, type Contact } from "@/components/form/ContactFields";
import { WhenFields, describeWhen, emptyWhen, validateWhen, type When } from "@/components/form/WhenFields";
import { StopsEditor, newStop, stopFlags, type Stop } from "@/components/form/StopsEditor";
import { Submitted } from "@/components/form/Submitted";
import { submitRequest } from "@/app/actions/submitRequest";


const MINE = "Your items";

type State = {
  step: 1 | 2 | 3 | 4;
  stops: Stop[];
  when: When;
  qty: Record<string, number>;
  custom: CustomItem[];
  contact: Contact;
  termsAccepted: boolean;
};

const initial: State = {
  step: 1, stops: [newStop("pickup"), newStop("dropoff")], when: emptyWhen, qty: {}, custom: [], contact: emptyContact, termsAccepted: false,
};

const STEPS = ["Route and date", "Items and access", "Your details", "Review"];
const REVIEW_MSG = "We'll check the best way to move your items and confirm the price with you.";

export function QuoteForm({ startsInstant }: { startsInstant: boolean }) {
  const [priced, setPriced] = useState(true);
  const [s, setS] = usePersistentState<State>(QUOTE_DRAFT_KEY, initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stopErrors, setStopErrors] = useState<Record<number, string>>({});
  const [done, setDone] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isTest, setIsTest] = useState(true);
  const [emailed, setEmailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function send() {
    setPending(true);
    setFormError(null);
    try {
      const res = await submitRequest({ service: "fixed", stops: s.stops, when: s.when, contact: s.contact, qty: s.qty, custom: s.custom, termsAccepted: s.termsAccepted });
      if (res.ok) { setSaved(res.saved); setIsTest(res.isTest); setEmailed(res.emailed); setPriced(res.priced); setDone(res.reference); window.scrollTo({ top: 0 }); }
      else setFormError(res.error);
    } catch {
      setFormError("Sorry, something went wrong. Please try again or call us.");
    } finally {
      setPending(false);
    }
  }
  const [search, setSearch] = useState("");
  const [room, setRoom] = useState<string>("All");
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS({ ...s, [k]: v });

  const volume = totalVolume(s.qty, s.custom);
  const count = itemCount(s.qty, s.custom);
  const routeReady = s.stops.filter((x) => x.kind === "pickup").some((x) => x.address.trim()) &&
    s.stops.filter((x) => x.kind === "dropoff").some((x) => x.address.trim());
  const ready = routeReady && count > 0;
  const accessFlags = s.stops.reduce((n, st) => n + stopFlags(st).length, 0);
  const heavyItems = catalog.filter((c) => c.heavy).reduce((n, c) => n + (s.qty[c.id] ?? 0), 0);
  const customUnknown = s.custom.some((c) => customM3(c) == null);
  const pc = usePricing();
  const sameDay = (s.when.mode ?? "specific") === "specific" && s.when.date !== "" && s.when.date === todayNZ();
  // Nothing is looked up until there's a price to show.
  const cover = useCoverage("fixed", startsInstant, ready ? s.stops.map((x) => x.address) : [], {
    volumeM3: volume, sameDay: sameDay || s.when.mode === "asap", access: accessFlags > 0, heavy: heavyItems > 0, unknownItems: customUnknown,
  }, 500);
  const { far } = cover;
  const manual = cover.status !== "instant";
  const local = fixedEstimate({ volumeM3: volume, stops: s.stops.length, accessFlags, heavyItems, customUnknown }, pc);
  const est = manual ? longDistance(local, far ? undefined : "Price to be confirmed") : local;
  const price = cover.status === "checking" ? "Checking…" : manual ? "We'll confirm your price" : formatNZD(est.totalCents);
  const manualNote = cover.status === "checking" ? "Checking the price for your addresses." : far ? "This is a long-distance move, so we'll work out the price and contact you." : "We price moves like this one by hand, so we'll work it out and contact you.";
  const reviewReasons = [
    "Every fixed price is checked by our team before it's confirmed",
    ...(far ? ["Long-distance move: priced on distance, travel time and any ferry"] : []),
    ...(customUnknown ? ["Some custom items are missing measurements"] : []),
    ...(heavyItems ? ["Heavy or special items"] : []),
    ...(accessFlags ? ["Stairs or access restrictions"] : []),
    ...(sameDay && pc.fixed.sameDayNeedsReview ? ["Same-day move"] : []),
  ];

  // A search looks through every room; otherwise show the chosen room, or only what's been added.
  const filtered = useMemo(() => {
    if (search.trim()) return searchCatalog(search);
    if (room === MINE) return count ? catalog.filter((c) => (s.qty[c.id] ?? 0) > 0) : catalog;
    return catalog.filter((c) => room === "All" || c.room === room);
  }, [search, room, s.qty, count]);
  const inRoom = (r: string) => catalog.reduce((n, c) => n + (c.room === r ? s.qty[c.id] ?? 0 : 0), 0);
  const addCustom = (name = "") => set("custom")([...s.custom, { id: crypto.randomUUID(), name, lengthCm: "", widthCm: "", heightCm: "", qty: 1 }]);

  function go(step: State["step"]) {
    setS({ ...s, step });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function validateStep(): boolean {
    const err: Record<string, string> = {};
    const se: Record<number, string> = {};
    if (s.step === 1) {
      s.stops.forEach((st, i) => { if (!st.address.trim()) se[i] = "Please enter this address."; });
      const w = validateWhen(s.when);
      if (w) Object.assign(err, w);
    }
    if (s.step === 2 && count === 0) err.items = "Please add at least one item.";
    if (s.step === 3) Object.assign(err, validateContact(s.contact));
    if (s.step === 4 && !s.termsAccepted) err.terms = "Please confirm before sending.";
    setErrors(err);
    setStopErrors(se);
    const ok = !Object.keys(err).length && !Object.keys(se).length;
    if (!ok) setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid='true'], [data-error]")?.focus(), 0);
    return ok;
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep()) return;
    if (s.step < 4) go((s.step + 1) as State["step"]);
    else void send();
  }

  const setQty = (id: string, n: number) => setS({ ...s, qty: { ...s.qty, [id]: Math.max(0, n) } });

  if (done)
    return (
      <Submitted saved={saved} isTest={isTest} emailedTo={emailed ? s.contact.email : undefined} reference={done} heading="Quote request received" onReset={() => { setS(initial); setDone(null); }}>
        <p>{s.stops.map((x) => x.address).join(" → ")}</p>
        <p>{describeWhen(s.when)}, preferred start {s.when.time}.</p>
        <p>{count} items, about {volume} m³.</p>
        <p className="text-xl font-black">{priced && !manual ? `Provisional estimate ${price}` : "We'll confirm your price"}</p>
        <p>{REVIEW_MSG}</p>
      </Submitted>
    );

  const summary = (
    <aside aria-label="Your quote" className="rounded-2xl border-2 border-brand-blue bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-blue">Your fixed price</p>
      <p className={`mt-1 font-black ${ready && manual ? "text-2xl" : "text-4xl"}`} aria-live="polite">{ready ? price : "–"}</p>
      {ready && manual ? (
        <p className="mt-1 text-sm text-neutral-700">{manualNote}</p>
      ) : ready ? (
        <p className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-bold uppercase text-amber-900">Provisional, to be confirmed</p>
      ) : (
        <p className="mt-1 text-sm text-neutral-600">Add your addresses and at least one item to see a price.</p>
      )}
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Stops</dt><dd className="font-semibold">{s.stops.filter((x) => x.address.trim()).length}</dd></div>
        <div className="flex justify-between"><dt>Items</dt><dd className="font-semibold">{count}</dd></div>
        <div className="flex justify-between"><dt>Estimated volume</dt><dd className="font-semibold">{volume} m³</dd></div>
        {describeWhen(s.when) && <div className="flex justify-between gap-2"><dt>Date</dt><dd className="text-right font-semibold">{describeWhen(s.when)}</dd></div>}
      </dl>
      {ready && !manual && (
        <dl className="mt-3 space-y-1 border-t pt-3 text-sm">
          {est.lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-3"><dt className="text-neutral-700">{l.label}</dt><dd className="font-semibold">{formatNZD(l.cents)}</dd></div>
          ))}
          <ul className="list-disc pl-4 text-xs text-neutral-600">{est.breakdown.map((b) => <li key={b}>{b}</li>)}</ul>
          <div className="flex justify-between border-t pt-1"><dt>Deposit, if needed ({pc.depositPercent}%)</dt><dd className="font-semibold">{formatNZD(est.depositCents)}</dd></div>
          <div className="flex justify-between"><dt>Balance</dt><dd className="font-semibold">{formatNZD(est.balanceCents)}</dd></div>
        </dl>
      )}
      <ul className="mt-3 space-y-1 text-sm">
        <li className="flex gap-2"><span aria-hidden className="text-brand-orange">✓</span>Truck and movers included</li>
        <li className="flex gap-2"><span aria-hidden className="text-brand-orange">✓</span>No deposit until we confirm your price</li>
      </ul>
      <p className="mt-3 text-xs text-neutral-500">{pc.gstNote}. Valid {pc.fixed.quoteValidDays} days once confirmed.</p>
    </aside>
  );

  return (
    <form onSubmit={next} noValidate className="mx-auto grid max-w-6xl gap-6 px-4 pb-28 pt-8 lg:grid-cols-[1fr_360px] lg:pb-12">
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-black md:text-4xl">Fixed Price quote</h1>
          <p className="mt-2 text-neutral-700">Tell us where and what. We&apos;ll work out one price for the whole job.</p>
          <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Progress">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const state = n < s.step ? "done" : n === s.step ? "current" : "todo";
              return (
                <li key={label} aria-current={state === "current" ? "step" : undefined} className="text-center">
                  <span className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-black ${state === "todo" ? "bg-neutral-200 text-neutral-600" : state === "current" ? "bg-brand-blue text-white" : "bg-brand-yellow"}`}>
                    {state === "done" ? "✓" : n}
                  </span>
                  <span className={`mt-1 block text-xs sm:text-sm ${state === "current" ? "font-bold" : "text-neutral-600"}`}>{label}</span>
                </li>
              );
            })}
          </ol>
        </header>

        {s.step === 1 && (
          <>
            <Section title="Where are we going?" step={1}>
              <StopsEditor stops={s.stops} onChange={set("stops")} errors={stopErrors} />
            </Section>
            <Section title="When?">
              <WhenFields value={s.when} onChange={set("when")} error={{ date: errors.date, dateTo: errors.dateTo }} />
              {sameDay && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Same-day moves depend on availability. We&apos;ll confirm with you.</p>}
            </Section>
          </>
        )}

        {s.step === 2 && (
          <Section title="What are we moving?" step={2}>
            {errors.items && <p data-error tabIndex={-1} className="font-semibold text-red-700">{errors.items}</p>}
            <TextField label="Search items" value={search} onChange={setSearch} hint="Searches every room, for example sofa, fridge, telly or trampoline." />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by room">
              {["All", ...rooms, ...(count > 0 ? [MINE] : [])].map((r) => {
                const n = r === "All" ? 0 : r === MINE ? count : inRoom(r);
                const on = room === r && !search.trim();
                return (
                  <button key={r} type="button" aria-pressed={on} onClick={() => { setRoom(r); setSearch(""); }}
                    className={`min-h-9 rounded-full border-2 px-3 py-1 text-sm font-semibold ${on ? "border-brand-blue bg-brand-blue text-white" : r === MINE ? "border-brand-blue text-brand-blue" : "border-neutral-300"}`}>
                    {r}{n > 0 && <span className={`ml-1.5 rounded-full px-1.5 text-xs ${on ? "bg-white text-brand-blue" : "bg-brand-blue text-white"}`}>{n}</span>}
                  </button>
                );
              })}
            </div>
            {search.trim() && <p className="text-sm text-neutral-600" aria-live="polite">{filtered.length} match{filtered.length === 1 ? "" : "es"} for &ldquo;{search.trim()}&rdquo;</p>}
            <ul className="divide-y rounded-xl border">
              {filtered.map((c) => {
                const n = s.qty[c.id] ?? 0;
                return (
                  <li key={c.id} className={`flex items-center justify-between gap-3 px-3 py-2 ${n > 0 ? "bg-blue-50" : ""}`}>
                    <div className="min-w-0">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs text-neutral-600">
                        {c.room} · about {c.m3} m³ each
                        {c.heavy && <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900">heavy</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" aria-label={`Remove one ${c.name}`} disabled={n === 0} onClick={() => setQty(c.id, n - 1)}
                        className="h-11 w-11 rounded-full border-2 border-brand-blue text-xl font-bold text-brand-blue disabled:opacity-30">−</button>
                      <span className="w-7 text-center text-lg font-black" aria-label={`${n} ${c.name}`}>{n}</span>
                      <button type="button" aria-label={`Add one ${c.name}`} onClick={() => setQty(c.id, n + 1)}
                        className="h-11 w-11 rounded-full border-2 border-brand-blue bg-white text-xl font-bold text-brand-blue">+</button>
                    </div>
                  </li>
                );
              })}
              {filtered.length === 0 && (
                <li className="px-3 py-4">
                  <p className="text-neutral-700">Not on our list.</p>
                  {search.trim() && (
                    <button type="button" onClick={() => { addCustom(search.trim()); setSearch(""); }}
                      className="mt-2 rounded-full border-2 border-brand-blue px-4 py-2 font-semibold text-brand-blue">+ Add &ldquo;{search.trim()}&rdquo; as a custom item</button>
                  )}
                </li>
              )}
            </ul>

            <div>
              <p className="font-semibold">Something not on the list?</p>
              {s.custom.map((c, i) => {
                const upd = (patch: Partial<CustomItem>) => set("custom")(s.custom.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                const v = customM3(c);
                return (
                  <fieldset key={c.id} className="mt-3 rounded-xl border p-3">
                    <legend className="px-1 text-sm font-bold">Custom item {i + 1}</legend>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <div className="sm:col-span-4"><TextField label="What is it?" value={c.name} onChange={(x) => upd({ name: x })} /></div>
                      <TextField label="Length (cm)" inputMode="numeric" value={c.lengthCm} onChange={(x) => upd({ lengthCm: x })} />
                      <TextField label="Width (cm)" inputMode="numeric" value={c.widthCm} onChange={(x) => upd({ widthCm: x })} />
                      <TextField label="Height (cm)" inputMode="numeric" value={c.heightCm} onChange={(x) => upd({ heightCm: x })} />
                      <TextField label="How many" inputMode="numeric" value={String(c.qty)} onChange={(x) => upd({ qty: Math.max(1, parseInt(x) || 1) })} />
                    </div>
                    <p className="mt-2 text-sm text-neutral-700">
                      {v == null ? "Don't know the size? That's fine, we'll check it with you." : `About ${(Math.round(v * 100) / 100)} m³ each.`}
                    </p>
                    <button type="button" className="mt-1 text-sm font-semibold text-red-700 underline" onClick={() => set("custom")(s.custom.filter((_, j) => j !== i))}>Remove</button>
                  </fieldset>
                );
              })}
              <button type="button" onClick={() => addCustom()}
                className="mt-3 rounded-full border-2 border-brand-blue px-4 py-2 font-semibold text-brand-blue">+ Add a custom item</button>
            </div>
            <p className="rounded-lg bg-neutral-100 px-3 py-2 text-sm">
              Volumes are typical packed sizes and are only estimates. Your total so far: <strong>{volume} m³</strong> from {count} item{count === 1 ? "" : "s"}.
            </p>
          </Section>
        )}

        {s.step === 3 && (
          <Section title="Your details" step={3}>
            <ContactFields value={s.contact} onChange={set("contact")} errors={errors}
              notesLabel="Anything else we should know? (fragile items, tight spaces, timing)" />
          </Section>
        )}

        {s.step === 4 && (
          <Section title="Check and send" step={4}>
            <div className="space-y-3">
              <div><p className="font-semibold">Route</p><ol className="list-decimal pl-5">{s.stops.map((x, i) => <li key={i}>{x.kind === "pickup" ? "Pickup" : "Drop-off"}: {x.address}{stopFlags(x).length ? ` (${stopFlags(x).join(", ")})` : ""}</li>)}</ol>
                <button type="button" className="text-sm font-semibold text-brand-blue underline" onClick={() => go(1)}>Edit route or date</button></div>
              <div><p className="font-semibold">Date</p><p>{describeWhen(s.when)}, preferred start {s.when.time}</p></div>
              <div><p className="font-semibold">Items</p>
                <p>{[...catalog.filter((c) => s.qty[c.id]).map((c) => `${s.qty[c.id]} × ${c.name}`), ...s.custom.map((c) => `${c.qty} × ${c.name || "custom item"}`)].join(", ")}</p>
                <p className="text-sm text-neutral-600">About {volume} m³</p>
                <button type="button" className="text-sm font-semibold text-brand-blue underline" onClick={() => go(2)}>Edit items</button></div>
              <div><p className="font-semibold">Contact</p><p>{s.contact.name}, {s.contact.phone}, {s.contact.email}</p>
                <button type="button" className="text-sm font-semibold text-brand-blue underline" onClick={() => go(3)}>Edit details</button></div>
            </div>
            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-lg font-black">{manual ? price : `Provisional price: ${price}`}</p>
              <p className="mt-1">{REVIEW_MSG}</p>
              <ul className="mt-2 list-disc pl-5 text-sm">{reviewReasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <p className="mt-2 text-sm">You won&apos;t be asked for a deposit until we&apos;ve confirmed the price and the date with you.</p>
            </div>
            <Toggle label="I understand this price is provisional until Sweet as Mover confirms it" checked={s.termsAccepted} onChange={set("termsAccepted")} />
            {errors.terms && <p data-error tabIndex={-1} className="text-sm font-semibold text-red-700">{errors.terms}</p>}
            <p className="text-sm text-neutral-600">Bookings are made under our <a href="/terms" target="_blank" className="font-semibold text-brand-blue underline">terms and conditions</a>.</p>
          </Section>
        )}

        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-800">{formError}</p>}
        <div className="flex gap-3">
          {s.step > 1 && (
            <button type="button" onClick={() => go((s.step - 1) as State["step"])}
              className="flex-1 rounded-full border-2 border-brand-blue px-6 py-4 text-lg font-bold text-brand-blue">Back</button>
          )}
          <button type="submit" disabled={pending} className="flex-[2] rounded-full bg-brand-orange px-6 py-4 text-lg font-black text-brand-ink hover:bg-brand-yellow disabled:opacity-60">
            {s.step < 4 ? "Continue" : "Send my quote request"}
          </button>
        </div>
      </div>

      <div id="price" className="lg:sticky lg:top-24 lg:self-start">{summary}</div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t-2 border-brand-blue bg-white px-4 py-3 lg:hidden">
        <div>
          <p className="text-xs font-semibold uppercase text-neutral-600">Fixed price {ready && !manual ? "(provisional)" : ""}</p>
          <p className={`font-black ${ready && manual ? "text-base" : "text-2xl"}`} aria-live="polite">{ready ? price : "–"}</p>
        </div>
        <p className="text-right text-sm text-neutral-700">{count} items · {volume} m³</p>
      </div>
    </form>
  );
}

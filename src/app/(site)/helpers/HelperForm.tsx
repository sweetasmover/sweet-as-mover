"use client";
import { useState } from "react";
import { helperEstimate, longDistance } from "@/lib/pricing";
import { useCoverage } from "@/lib/useCoverage";
import { todayNZ } from "@/lib/dates";
import { formatNZD } from "@/lib/settings";
import { usePricing } from "@/components/PricingProvider";
import { usePersistentState } from "@/lib/usePersistentState";
import { Counter, HoursPicker, Section, Toggle } from "@/components/form/Fields";
import { AddressField } from "@/components/form/AddressField";
import { ContactFields, emptyContact, validateContact, type Contact } from "@/components/form/ContactFields";
import { WhenFields, describeWhen, emptyWhen, validateWhen, type When } from "@/components/form/WhenFields";
import { MobilePriceBar, PriceSummary } from "@/components/form/PriceSummary";
import { Submitted } from "@/components/form/Submitted";
import { submitRequest } from "@/app/actions/submitRequest";


type State = { helpers: number; hours: number; packing: boolean; address: string; when: When; contact: Contact };
const initial: State = { helpers: 2, hours: 2, packing: false, address: "", when: emptyWhen, contact: emptyContact };

export function HelperForm({ startsInstant }: { startsInstant: boolean }) {
  const [priced, setPriced] = useState(true);
  const [s, setS] = usePersistentState<State>("sam-helpers-v1", initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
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
      const res = await submitRequest({ service: "helpers", helpers: s.helpers, hours: s.hours, packing: s.packing, address: s.address, when: s.when, contact: s.contact });
      if (res.ok) { setSaved(res.saved); setIsTest(res.isTest); setEmailed(res.emailed); setPriced(res.priced); setDone(res.reference); window.scrollTo({ top: 0 }); }
      else setFormError(res.error);
    } catch {
      setFormError("Sorry, something went wrong. Please try again or call us.");
    } finally {
      setPending(false);
    }
  }
  const pc = usePricing();
  const cfg = pc.helpers;
  const cover = useCoverage("helpers", startsInstant, [s.address], { sameDay: s.when.mode === "asap" || ((s.when.mode ?? "specific") === "specific" && s.when.date !== "" && s.when.date === todayNZ()) });
  const manual = cover.status === "manual";
  const local = helperEstimate({ helpers: s.helpers, hours: s.hours, packing: s.packing }, pc);
  const est = manual ? longDistance(local, "Price to be confirmed") : local;
  const manualNote = cover.far ? "That's outside our usual area, so we'll work out the price and contact you." : "We price this by hand, so we'll work it out and contact you.";
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS({ ...s, [k]: v });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = { ...validateContact(s.contact) } as Record<string, string>;
    if (!s.address.trim()) err.address = "Please enter the job address.";
    const w = validateWhen(s.when);
    if (w) Object.assign(err, w);
    setErrors(err);
    if (Object.keys(err).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    void send();
  }

  if (done)
    return (
      <Submitted saved={saved} isTest={isTest} emailedTo={emailed ? s.contact.email : undefined} reference={done} heading="Helper request received" onReset={() => { setS(initial); setDone(null); }}>
        <p>{s.helpers} helper{s.helpers === 1 ? "" : "s"} for about {s.hours} hours{s.packing ? ", including packing" : ""}.</p>
        <p>{describeWhen(s.when)}, preferred start {s.when.time}, {s.address}.</p>
        <p className="text-xl font-black">{est.needsQuote || !priced ? "We'll confirm your price" : `Estimated total ${formatNZD(est.totalCents)}`}</p>
      </Submitted>
    );

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-6xl gap-6 px-4 pb-28 pt-8 lg:grid-cols-[1fr_360px] lg:pb-12">
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-black md:text-4xl">Helper Hire</h1>
          <p className="mt-2 text-neutral-700">Labour only, no truck. Great if you&apos;ve got your own trailer, van or rental truck and need strong hands.</p>
        </header>

        <Section title="Your helpers" step={1}>
          <Counter label="How many helpers?" value={s.helpers} min={cfg.minHelpers} max={cfg.maxHelpers} onChange={set("helpers")}
            hint={`${formatNZD(cfg.perHelperCentsPerHour)} per helper per hour`} />
          <HoursPicker label="Estimated hours" value={s.hours} min={cfg.minimumHours} step={cfg.incrementMinutes / 60} onChange={set("hours")}
            hint={`${cfg.minimumHours}-hour minimum, then ${cfg.incrementMinutes}-minute increments. You're charged for the actual time worked.`} />
          <Toggle label="Add packing help" hint="Our helpers can pack and wrap as well as lift." checked={s.packing} onChange={set("packing")} />
        </Section>

        <Section title="Where and when" step={2}>
          <AddressField label="Job address" value={s.address} onChange={set("address")} error={errors.address}
            hint="Where should the helpers meet you? Start typing and pick from the list." />
          <WhenFields value={s.when} onChange={set("when")} error={{ date: errors.date, dateTo: errors.dateTo }} />
        </Section>

        <Section title="Your details" step={3}>
          <ContactFields value={s.contact} onChange={set("contact")} errors={errors}
            notesLabel="Anything we should know? (heavy items, stairs, parking)" />
        </Section>

        <div className="rounded-2xl border-2 border-neutral-200 p-5">
          {est.needsQuote ? <p className="text-lg">{manualNote}</p> : <>
            <p className="text-lg">Estimated total: <strong className="text-2xl font-black">{formatNZD(est.totalCents)}</strong></p>
            <p className="text-sm text-neutral-600">Deposit, if needed: {formatNZD(est.depositCents)} ({pc.depositPercent}%). Final amount is based on the actual time worked.</p>
          </>}
          {formError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-800">{formError}</p>}
          <button type="submit" disabled={pending} className="mt-4 w-full rounded-full bg-brand-orange px-6 py-4 text-lg font-black text-brand-ink hover:bg-brand-yellow disabled:opacity-60">
            Request my helpers
          </button>
        </div>
      </div>

      <div id="price" className="lg:sticky lg:top-24 lg:self-start">
        <PriceSummary title="Helper Hire estimate" estimate={est} ready quoteNote={manual ? manualNote : undefined}
          inclusions={["Helpers only, no truck", "Lifting, loading and unloading", "Charged on actual time worked"]} />
      </div>
      <MobilePriceBar estimate={est} ready targetId="price" />
    </form>
  );
}

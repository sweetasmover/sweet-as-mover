"use client";
import { useState } from "react";
import { hourlyEstimate, longDistance, type HourlyInput } from "@/lib/pricing";
import { useCoverage } from "@/lib/useCoverage";
import { todayNZ } from "@/lib/dates";
import { formatNZD } from "@/lib/settings";
import { usePricing } from "@/components/PricingProvider";
import { DEFAULT_PRICING } from "@/lib/pricingConfig";
import { usePersistentState } from "@/lib/usePersistentState";
import { Choice, Counter, HoursPicker, Section, TextField, Toggle } from "@/components/form/Fields";
import { ContactFields, emptyContact, validateContact, type Contact } from "@/components/form/ContactFields";
import { WhenFields, describeWhen, emptyWhen, validateWhen, type When } from "@/components/form/WhenFields";
import { StopsEditor, newStop, stopFlags, type Stop } from "@/components/form/StopsEditor";
import { MobilePriceBar, PriceSummary } from "@/components/form/PriceSummary";
import { Submitted } from "@/components/form/Submitted";
import { submitRequest } from "@/app/actions/submitRequest";


type State = HourlyInput & {
  bedrooms: number;
  hoursTouched: boolean;
  stops: Stop[];
  when: When;
  contact: Contact;
  highValue: string;
  termsAccepted: boolean;
};

const initial: State = {
  tier: "standard", movers: 2, bedrooms: 2, hours: DEFAULT_PRICING.hourly.suggestedHoursByBedrooms["2"], hoursTouched: false,
  packing: false, packers: 1, packingHours: 2, supplies: false,
  stops: [newStop("pickup"), newStop("dropoff")], when: emptyWhen, contact: emptyContact, highValue: "", termsAccepted: false,
};

const bedroomOptions = [
  { value: 0, label: "Studio or a few items" }, { value: 1, label: "1 bedroom" }, { value: 2, label: "2 bedrooms" },
  { value: 3, label: "3 bedrooms" }, { value: 4, label: "4 bedrooms" }, { value: 5, label: "5+ bedrooms" },
];

export function HourlyForm({ startsInstant }: { startsInstant: boolean }) {
  const [priced, setPriced] = useState(true);
  const [s, setS] = usePersistentState<State>("sam-hourly-v1", initial);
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
      const res = await submitRequest({ service: "hourly", tier: s.tier, movers: s.movers, bedrooms: s.bedrooms, hours: s.hours, packing: s.packing, packers: s.packers, packingHours: s.packingHours, supplies: s.supplies, stops: s.stops, when: s.when, contact: s.contact, highValue: s.highValue, termsAccepted: s.termsAccepted });
      if (res.ok) { setSaved(res.saved); setIsTest(res.isTest); setEmailed(res.emailed); setPriced(res.priced); setDone(res.reference); window.scrollTo({ top: 0 }); }
      else setFormError(res.error);
    } catch {
      setFormError("Sorry, something went wrong. Please try again or call us.");
    } finally {
      setPending(false);
    }
  }
  const pc = usePricing();
  const cfg = pc.hourly;
  const cover = useCoverage("hourly", startsInstant, s.stops.map((x) => x.address), {
    sameDay: s.when.mode === "asap" || ((s.when.mode ?? "specific") === "specific" && s.when.date !== "" && s.when.date === todayNZ()), access: s.stops.some((x) => stopFlags(x).length > 0), highValue: !!s.highValue.trim(),
  });
  const manual = cover.status === "manual";
  const manualNote = cover.far ? "This is a long-distance move, so we'll work out the price and contact you." : "We price moves like this one by hand, so we'll work it out and contact you.";
  const est = manual ? longDistance(hourlyEstimate(s, pc), cover.far ? undefined : "Price to be confirmed") : hourlyEstimate(s, pc);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS({ ...s, [k]: v });
  const rateFor = (tier: State["tier"]) => cfg.rates[tier]?.[String(s.movers)] ?? null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = { ...validateContact(s.contact) } as Record<string, string>;
    const w = validateWhen(s.when);
    if (w) Object.assign(err, w);
    if (!s.termsAccepted) err.terms = "Please confirm you've read how hourly pricing works.";
    const se: Record<number, string> = {};
    s.stops.forEach((st, i) => { if (!st.address.trim()) se[i] = "Please enter this address."; });
    setErrors(err);
    setStopErrors(se);
    if (Object.keys(err).length || Object.keys(se).length) {
      setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(), 0);
      return;
    }
    void send();
  }

  if (done)
    return (
      <Submitted saved={saved} isTest={isTest} emailedTo={emailed ? s.contact.email : undefined} reference={done} heading={est.needsQuote || !priced ? "Quote request received" : "Booking request received"}
        onReset={() => { setS(initial); setDone(null); }}>
        <p>{s.tier === "premium" ? "Premium" : "Standard"}: truck and {s.movers} movers, about {s.hours} hours.</p>
        <p>{describeWhen(s.when)}, preferred start {s.when.time}.</p>
        <p>{s.stops.map((x) => x.address).join(" → ")}</p>
        <p className="text-xl font-black">{est.needsQuote || !priced ? "We'll confirm your price" : `Estimated total ${formatNZD(est.totalCents)}`}</p>
      </Submitted>
    );

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-6xl gap-6 px-4 pb-28 pt-8 lg:grid-cols-[1fr_360px] lg:pb-12">
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-black md:text-4xl">Hourly Rate</h1>
          <p className="mt-2 text-neutral-700">Truck and movers included, billed by the hour from our yard and back. Best for full house and office moves.</p>
        </header>

        <Section title="Choose your crew" step={1}>
          <Choice label="Service level" value={s.tier} onChange={set("tier")} options={[
            { value: "standard", label: "Standard", hint: rateFor("standard") ? `${formatNZD(rateFor("standard"))}/hour with ${s.movers} movers` : "Price on request" },
            { value: "premium", label: "Premium", hint: rateFor("premium") ? `${formatNZD(rateFor("premium"))}/hour with ${s.movers} movers` : "Price on request" },
          ]} />
          <Counter label="Movers" value={s.movers} min={1} max={4} onChange={(v) => set("movers")(v as State["movers"])}
            hint="Two movers suit most homes. Pick more for big or tricky moves." />
          <Choice label="Size of your move" value={s.bedrooms} options={bedroomOptions}
            onChange={(b) => setS({ ...s, bedrooms: b, hours: s.hoursTouched ? s.hours : cfg.suggestedHoursByBedrooms[b] })} />
          <HoursPicker label="Estimated hours" value={s.hours} min={cfg.minimumHours} step={cfg.incrementMinutes / 60}
            onChange={(h) => setS({ ...s, hours: h, hoursTouched: true })}
            hint={`Suggested for your move size: about ${cfg.suggestedHoursByBedrooms[s.bedrooms]} hours (an example, not a promise). Adjust if you know better.`} />
        </Section>

        <Section title="Packing (optional)" step={2}>
          <Toggle label="Add packing service" checked={s.packing} onChange={set("packing")}
            hint={`${formatNZD(cfg.packingPerPackerCentsPerHour)} per packer per hour`} />
          {s.packing && (
            <>
              <Counter label="Packers" value={s.packers} min={1} max={4} onChange={set("packers")} />
              <HoursPicker label="Packing hours" value={s.packingHours} min={cfg.minimumHours} step={cfg.incrementMinutes / 60} onChange={set("packingHours")} />
              <Toggle label="Add packing supplies (boxes, tape, wrap)" hint="Price on request" checked={s.supplies} onChange={set("supplies")} />
            </>
          )}
        </Section>

        <Section title="How hourly pricing works" step={3}>
          <ul className="list-disc space-y-1 pl-5 text-neutral-800">
            <li>Time runs from when the truck leaves our yard until it&apos;s back, so return travel is counted once.</li>
            <li>{cfg.minimumHours}-hour minimum, then {cfg.incrementMinutes}-minute increments.</li>
            <li>The hours above are an estimate. Your final bill is based on the actual time taken.</li>
            <li>Waiting time, extra stops and tricky access can add time.</li>
          </ul>
          <Toggle label="I understand how hourly pricing works" checked={s.termsAccepted} onChange={set("termsAccepted")} />
          {errors.terms && <p className="text-sm font-semibold text-red-700">{errors.terms}</p>}
          <p className="text-sm text-neutral-600">Bookings are made under our <a href="/terms" target="_blank" className="font-semibold text-brand-blue underline">terms and conditions</a>.</p>
        </Section>

        <Section title="Addresses" step={4}>
          <StopsEditor stops={s.stops} onChange={set("stops")} errors={stopErrors} />
        </Section>

        <Section title="Date and time" step={5}>
          <WhenFields value={s.when} onChange={set("when")} error={{ date: errors.date, dateTo: errors.dateTo }} />
        </Section>

        <Section title="Your details" step={6}>
          <ContactFields value={s.contact} onChange={set("contact")} errors={errors} />
          <TextField label="High-value or fragile items" value={s.highValue} onChange={set("highValue")} multiline
            hint="For example a piano, artwork or antiques. We'll talk to you about how best to move them." />
        </Section>

        <div className="rounded-2xl border-2 border-neutral-200 p-5">
          {est.needsQuote ? (
            <p className="text-lg">{manual ? manualNote : "Some options you picked don't have a set price yet, so we'll confirm the price with you."}</p>
          ) : (
            <>
              <p className="text-lg">Estimated total: <strong className="text-2xl font-black">{formatNZD(est.totalCents)}</strong></p>
              <p className="text-sm text-neutral-600">Deposit, if needed: {formatNZD(est.depositCents)} ({pc.depositPercent}%). Estimated balance {formatNZD(est.balanceCents)}.</p>
            </>
          )}
          {formError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-800">{formError}</p>}
          <button type="submit" disabled={pending} className="mt-4 w-full rounded-full bg-brand-orange px-6 py-4 text-lg font-black text-brand-ink hover:bg-brand-yellow disabled:opacity-60">
            {est.needsQuote ? "Request a quote" : "Request this booking"}
          </button>
        </div>
      </div>

      <div id="price" className="lg:sticky lg:top-24 lg:self-start">
        <PriceSummary title="Hourly estimate" estimate={est} ready quoteNote={manual ? manualNote : undefined}
          inclusions={["Truck and movers included", "Loading, transport and unloading", "Charged on actual time taken"]} />
      </div>
      <MobilePriceBar estimate={est} ready targetId="price" />
    </form>
  );
}

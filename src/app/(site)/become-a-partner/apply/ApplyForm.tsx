"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { browserClient } from "@/lib/supabase/browser";
import { hasSupabase } from "@/lib/supabase/env";
import { Section, Select, TextField, Toggle } from "@/components/form/Fields";
import { MIN_PASSWORD } from "@/lib/admin/password";
import { REGIONS, SERVICES, VEHICLE_TYPES } from "@/lib/partners/constants";
import { APPLY_STEPS, MAX_VEHICLES, emptyApplication, emptyVehicle, stepErrors, toPayload, type ApplicationInput, type VehicleInput } from "@/lib/partners/application";

function CheckGroup({ label, options, value, onChange, error }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void; error?: string }) {
  return (
    <fieldset>
      <legend className="font-semibold">{label} <span className="text-red-700" aria-hidden>*</span></legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <label key={o} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 ${on ? "border-brand-blue bg-blue-50" : "border-neutral-200"}`}>
              <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} className="h-5 w-5 accent-brand-blue" />
              <span className="font-medium">{o}</span>
            </label>
          );
        })}
      </div>
      {error && <p className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
    </fieldset>
  );
}

export function ApplyForm() {
  const [a, setA] = useState<ApplicationInput>(emptyApplication);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [done, setDone] = useState<null | "confirm" | "existing">(null);
  const top = useRef<HTMLDivElement>(null);

  const set = <K extends keyof ApplicationInput>(k: K, v: ApplicationInput[K]) => setA((p) => ({ ...p, [k]: v }));
  const setVehicle = (i: number, patch: Partial<VehicleInput>) =>
    setA((p) => ({ ...p, vehicles: p.vehicles.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function next() {
    const e = stepErrors(step, a);
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep(step + 1);
    scrollTop();
  }
  function back() { setErrors({}); setStep(step - 1); scrollTop(); }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (step < APPLY_STEPS.length - 1) return next(); // Enter key on an earlier step
    setFailure(undefined);
    for (let s = 0; s < 4; s++) {
      const e = stepErrors(s, a);
      if (Object.keys(e).length) { setErrors(e); setStep(s); return; }
    }
    const e: Record<string, string> = {};
    if (password.length < MIN_PASSWORD) e.password = `Use at least ${MIN_PASSWORD} characters.`;
    else if (password !== password2) e.password2 = "The two passwords don't match.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      const sb = browserClient();
      const payload = toPayload(a);
      const { error } = await sb.rpc("submit_partner_application", { p: payload });
      if (error) {
        if (/already_applied/.test(error.message)) return setFailure("We already have an application for this email. Sign in on the partner login page to see its status.");
        if (/missing_required/.test(error.message)) return setFailure("Some required details are missing. Please check the first step.");
        return setFailure("We couldn't send your application. Please try again, or call us.");
      }
      const { data, error: authError } = await sb.auth.signUp({
        email: payload.email, password,
        options: { emailRedirectTo: `${window.location.origin}/admin/auth/callback?next=/partner/dashboard`, data: { account_type: "partner", full_name: payload.owner_name } },
      });
      // The application is saved either way. An existing account just signs in as usual.
      if (authError || (data.user && data.user.identities?.length === 0)) return setDone("existing");
      setDone("confirm");
    } finally {
      setBusy(false);
    }
  }

  if (!hasSupabase()) return <p className="rounded-xl bg-amber-50 p-4">Applications are not open yet. Please contact us instead.</p>;

  if (done) {
    return (
      <div role="status" className="space-y-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6">
        <h2 className="text-2xl font-black">Application received. Thank you!</h2>
        {done === "confirm" ? (
          <p>We&rsquo;ve emailed <strong>{a.email.trim().toLowerCase()}</strong> a link to confirm your address. Confirm it, then sign in to the partner portal to follow your application.</p>
        ) : (
          <p>Your application is saved. This email already has a login, so sign in with your existing password to follow your application.</p>
        )}
        <p>We&rsquo;ll review your details and may contact you for documents such as your driver licence and insurance certificate.</p>
        <Link href="/partner/login" className="inline-block rounded-full bg-brand-blue px-6 py-3 font-bold text-white">Go to partner login</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div ref={top} className="scroll-mt-24">
        <p className="text-sm font-semibold text-neutral-600">Step {step + 1} of {APPLY_STEPS.length}</p>
        <ol className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden>
          {APPLY_STEPS.map((s, i) => <li key={s} className={`h-2 rounded-full ${i <= step ? "bg-brand-orange" : "bg-neutral-200"}`} />)}
        </ol>
      </div>

      {step === 0 && (
        <Section title="Your business" step={1}>
          <TextField label="Business name" value={a.business_name} onChange={(v) => set("business_name", v)} required error={errors.business_name} autoComplete="organization" />
          <TextField label="Trading name" value={a.trading_name} onChange={(v) => set("trading_name", v)} hint="If different from your business name." />
          <TextField label="Owner's full name" value={a.owner_name} onChange={(v) => set("owner_name", v)} required error={errors.owner_name} autoComplete="name" />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Mobile" type="tel" value={a.mobile} onChange={(v) => set("mobile", v)} required error={errors.mobile} autoComplete="tel" />
            <TextField label="Email" type="email" value={a.email} onChange={(v) => set("email", v)} required error={errors.email} autoComplete="email" hint="This becomes your partner login." />
          </div>
          <TextField label="Business address" value={a.address} onChange={(v) => set("address", v)} autoComplete="street-address" />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="NZBN" value={a.nzbn} onChange={(v) => set("nzbn", v)} error={errors.nzbn} inputMode="numeric" hint="New Zealand Business Number, 13 digits." />
            <div className="pt-7"><Toggle label="GST registered" checked={a.gst_registered} onChange={(v) => set("gst_registered", v)} /></div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Years of moving experience" value={a.years_experience} onChange={(v) => set("years_experience", v)} error={errors.years_experience} inputMode="numeric" />
            <TextField label="Movers you can supply" value={a.movers_available} onChange={(v) => set("movers_available", v)} error={errors.movers_available} inputMode="numeric" hint="Including yourself." />
          </div>
        </Section>
      )}

      {step === 1 && (
        <Section title="Your vehicles" step={2}>
          <p className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Sizes and capacity help us offer you suitable jobs. They stay private to our office and are never shown to customers.
          </p>
          {errors.vehicles && <p className="text-sm font-semibold text-red-700">{errors.vehicles}</p>}
          {a.vehicles.map((v, i) => (
            <fieldset key={i} className="space-y-4 rounded-xl border-2 border-neutral-200 p-4">
              <legend className="px-1 font-bold">Vehicle {i + 1}</legend>
              <Select label="Vehicle type" value={v.vehicle_type} onChange={(x) => setVehicle(i, { vehicle_type: x })} options={VEHICLE_TYPES} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Registration" value={v.registration} onChange={(x) => setVehicle(i, { registration: x })} />
                <TextField label="Make and model" value={v.make_model} onChange={(x) => setVehicle(i, { make_model: x })} />
              </div>
              <TextField label="Internal dimensions" value={v.internal_dimensions} onChange={(x) => setVehicle(i, { internal_dimensions: x })} hint="Length × width × height, e.g. 4.2 × 2.1 × 2.2 m" />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Capacity (m³)" value={v.capacity_m3} onChange={(x) => setVehicle(i, { capacity_m3: x })} error={errors[`v${i}.capacity_m3`]} inputMode="decimal" />
                <TextField label="Payload (kg)" value={v.payload_kg} onChange={(x) => setVehicle(i, { payload_kg: x })} error={errors[`v${i}.payload_kg`]} inputMode="numeric" />
              </div>
              <Toggle label="Tail lift" checked={v.tail_lift} onChange={(x) => setVehicle(i, { tail_lift: x })} />
              {a.vehicles.length > 1 && (
                <button type="button" onClick={() => set("vehicles", a.vehicles.filter((_, j) => j !== i))} className="inline-flex items-center gap-1 text-sm font-semibold text-red-700">
                  <Trash2 className="h-4 w-4" aria-hidden /> Remove this vehicle
                </button>
              )}
            </fieldset>
          ))}
          {a.vehicles.length < MAX_VEHICLES && (
            <button type="button" onClick={() => set("vehicles", [...a.vehicles, emptyVehicle()])} className="inline-flex items-center gap-2 rounded-full border-2 border-brand-blue px-4 py-2 font-semibold text-brand-blue">
              <Plus className="h-4 w-4" aria-hidden /> Add another vehicle
            </button>
          )}
        </Section>
      )}

      {step === 2 && (
        <Section title="Areas and services" step={3}>
          <CheckGroup label="Where do you work?" options={REGIONS} value={a.regions} onChange={(v) => set("regions", v)} error={errors.regions} />
          <CheckGroup label="What services do you offer?" options={SERVICES} value={a.services} onChange={(v) => set("services", v)} error={errors.services} />
          <TextField label="Equipment you carry" value={a.equipment} onChange={(v) => set("equipment", v)} multiline hint="For example trolleys, blankets, straps, piano board, tools." />
        </Section>
      )}

      {step === 3 && (
        <Section title="Verification" step={4}>
          <p>Before you can accept jobs we&rsquo;ll check your details. We may ask you to send:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>Your driver licence (and those of any drivers you use)</li>
            <li>Proof of insurance, such as goods-in-transit and public liability</li>
            <li>Vehicle registration and a current WOF or COF</li>
            <li>Your NZBN and GST number, if you have them</li>
          </ul>
          <p className="text-sm text-neutral-600">Don&rsquo;t upload documents here. We&rsquo;ll tell you how to send them securely once we&rsquo;ve reviewed your application.</p>
          <Toggle label="The details in this application are true and correct" checked={a.confirm_accurate} onChange={(v) => set("confirm_accurate", v)} />
          {errors.confirm_accurate && <p className="text-sm font-semibold text-red-700">{errors.confirm_accurate}</p>}
          <Toggle label="I can provide the documents above if asked" checked={a.confirm_documents} onChange={(v) => set("confirm_documents", v)} />
          {errors.confirm_documents && <p className="text-sm font-semibold text-red-700">{errors.confirm_documents}</p>}
        </Section>
      )}

      {step === 4 && (
        <Section title="Create your login" step={5}>
          <p>You&rsquo;ll use <strong>{a.email.trim().toLowerCase()}</strong> and this password to sign in to the partner portal and follow your application.</p>
          <TextField label="Choose a password" type="password" value={password} onChange={setPassword} required error={errors.password} autoComplete="new-password"
            hint={`At least ${MIN_PASSWORD} characters. Don't reuse a password from another site.`} />
          <TextField label="Type the password again" type="password" value={password2} onChange={setPassword2} required error={errors.password2} autoComplete="new-password" />
        </Section>
      )}

      {failure && <p role="alert" className="rounded-xl bg-red-50 p-4 font-semibold text-red-800">{failure}</p>}
      {Object.keys(errors).length > 0 && <p role="alert" className="font-semibold text-red-700">Please fix the highlighted fields.</p>}

      <div className="flex items-center justify-between gap-3">
        {step > 0 ? <button type="button" onClick={back} className="rounded-full border-2 border-neutral-300 px-6 py-3 font-bold">Back</button> : <span />}
        {step < APPLY_STEPS.length - 1 ? (
          <button type="button" onClick={next} className="rounded-full bg-brand-blue px-8 py-3 font-bold text-white">Next</button>
        ) : (
          <button type="submit" disabled={busy} className="rounded-full bg-brand-orange px-8 py-3 font-bold text-white disabled:opacity-60">{busy ? "Sending…" : "Submit application"}</button>
        )}
      </div>
    </form>
  );
}

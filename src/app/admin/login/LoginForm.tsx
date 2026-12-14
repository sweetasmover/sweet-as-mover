"use client";
import Image from "next/image";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { hasSupabase } from "@/lib/supabase/env";
import { TextField } from "@/components/form/Fields";

export function LoginForm({ notice }: { notice?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [rateLimited, setRateLimited] = useState(false);
  const [code, setCode] = useState("");
  const [codeState, setCodeState] = useState<"idle" | "checking" | "error">("idle");
  const ready = hasSupabase();

  // A 6-digit code works in any browser and inside the home-screen app, where email links can open elsewhere.
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 6) return setCodeState("error");
    setCodeState("checking");
    const { error } = await browserClient().auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "email" });
    if (error) return setCodeState("error");
    // A full page load so the server sees the new sign-in cookies.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin");
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setState("error");
    setState("sending");
    const { error } = await browserClient().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/admin/auth/callback` },
    });
    if (error) setRateLimited(error.status === 429 || /rate limit/i.test(error.message));
    setState(error ? "error" : "sent");
  }

  return (
    <div className="px-4 pt-[max(2rem,env(safe-area-inset-top))]">
    <div className="mx-auto mt-6 max-w-md space-y-4 rounded-2xl border-2 border-neutral-200 bg-white p-6 shadow-sm">
      <Image src="/icons/admin-192.png" alt="Sweet as Mover" width={72} height={72} className="mx-auto h-18 w-18 rounded-2xl" priority />
      <h1 className="text-center text-2xl font-black">SAM Office sign in</h1>
      {notice && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{notice}</p>}
      {!ready ? (
        <p>The database isn&apos;t connected to this website yet.</p>
      ) : state === "sent" ? (
        <div className="space-y-3">
          <p role="status">Check your email. Tap the sign-in link in the same browser you&apos;re using now, or type the 6-digit code from the email here.</p>
          <form onSubmit={verify} className="space-y-3">
            <TextField label="6-digit code" value={code} onChange={setCode} inputMode="numeric" autoComplete="one-time-code"
              error={codeState === "error" ? "That code didn't work. Check it, or request a new email." : undefined} />
            <button type="submit" disabled={codeState === "checking"} className="w-full rounded-full bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60">
              {codeState === "checking" ? "Checking…" : "Sign in with code"}
            </button>
          </form>
          <button type="button" onClick={() => setState("idle")} className="text-sm font-semibold text-brand-blue underline">Use a different email</button>
        </div>
      ) : (
        <form onSubmit={send} className="space-y-4">
          <TextField label="Work email" type="email" value={email} onChange={setEmail} required autoComplete="email"
            error={state === "error" ? (rateLimited ? "Too many sign-in emails were sent. Please wait an hour, then try once." : "Please enter a valid email, or try again in a minute.") : undefined} />
          <button type="submit" disabled={state === "sending"} className="w-full rounded-full bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60">
            {state === "sending" ? "Sending…" : "Email me a sign-in link"}
          </button>
          <p className="text-sm text-neutral-600">Only Sweet as Mover staff with an account can see the dashboard.</p>
        </form>
      )}
    </div>
    <details className="mx-auto mt-4 max-w-md rounded-xl bg-white p-4 text-sm shadow-sm">
      <summary className="cursor-pointer font-semibold">Add SAM Office to your phone&apos;s home screen</summary>
      <p className="mt-2"><strong>iPhone (Safari):</strong> tap the Share button, then <em>Add to Home Screen</em>.</p>
      <p className="mt-1"><strong>Android (Chrome):</strong> tap the ⋮ menu, then <em>Add to Home screen</em> or <em>Install app</em>.</p>
    </details>
    </div>
  );
}

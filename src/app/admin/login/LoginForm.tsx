"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { hasSupabase } from "@/lib/supabase/env";
import { TextField } from "@/components/form/Fields";

export function LoginForm({ notice }: { notice?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const ready = hasSupabase();

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setState("error");
    setState("sending");
    const { error } = await browserClient().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/admin/auth/callback` },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <form onSubmit={send} className="mx-auto mt-12 max-w-md space-y-4 rounded-2xl border-2 border-neutral-200 p-6">
      <h1 className="text-2xl font-black">Staff sign in</h1>
      {notice && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{notice}</p>}
      {!ready ? (
        <p>The database isn&apos;t connected to this website yet.</p>
      ) : state === "sent" ? (
        <p role="status">Check your email for a sign-in link. It expires in an hour.</p>
      ) : (
        <>
          <TextField label="Work email" type="email" value={email} onChange={setEmail} required autoComplete="email"
            error={state === "error" ? "Please enter a valid email, or try again in a minute." : undefined} />
          <button type="submit" disabled={state === "sending"} className="w-full rounded-full bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60">
            {state === "sending" ? "Sending…" : "Email me a sign-in link"}
          </button>
          <p className="text-sm text-neutral-600">Only Sweet as Mover staff with an account can see the dashboard.</p>
        </>
      )}
    </form>
  );
}

"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { TextField } from "@/components/form/Fields";
import { MIN_PASSWORD } from "@/lib/admin/password";

// Reached while signed in: from a "Forgot or set password" email, or from the Password link in the dashboard.
export function SetPasswordForm({ home = "/admin", homeLabel = "Go to the dashboard" }: { home?: string; homeLabel?: string }) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (p1.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters.`);
    if (p1 !== p2) return setError("The two passwords don't match.");
    setBusy(true);
    const sb = browserClient();
    const { error } = await sb.auth.updateUser({ password: p1, data: { must_change_password: false } });
    // Get a fresh sign-in token so the dashboard sees the change straight away.
    if (!error) await sb.auth.refreshSession();
    setBusy(false);
    if (error) {
      if (/reauthenticat|recent/i.test(error.message)) return setError("For security, please sign out, then use \"Forgot or set password\" on the sign-in page.");
      if (/different from the old|same/i.test(error.message)) return setError("Please choose a password you haven't used here before.");
      return setError(error.message || "Couldn't save the password. Please try again.");
    }
    setDone(true);
  }

  return (
    <div className="px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-10">
      <div className="mx-auto mt-6 max-w-md space-y-4 rounded-2xl border-2 border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-center text-2xl font-black">Set your password</h1>
        {done ? (
          <div className="space-y-4" role="status">
            <p>Your password is saved. Next time, sign in with your email and this password.</p>
            <a href={home} className="block w-full rounded-full bg-brand-blue px-6 py-3 text-center font-bold text-white">{homeLabel}</a>
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4" noValidate>
            <TextField label="New password" type="password" value={p1} onChange={setP1} autoComplete="new-password" required
              hint={`At least ${MIN_PASSWORD} characters. Don't reuse a password from another site, and never send it to anyone.`} />
            <TextField label="Type it again" type="password" value={p2} onChange={setP2} autoComplete="new-password" required />
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-full bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60">
              {busy ? "Saving…" : "Save password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

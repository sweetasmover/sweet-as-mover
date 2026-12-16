"use client";
import Image from "next/image";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { hasSupabase } from "@/lib/supabase/env";
import { TextField } from "@/components/form/Fields";
import { MIN_PASSWORD } from "@/lib/admin/password";

type Mode = "password" | "link" | "forgot" | "signup";
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function goToDashboard(path = "/admin") {
  // A full page load so the server sees the new sign-in cookies.
  window.location.assign(path);
}

function friendly(msg: string, status?: number): string {
  if (status === 429 || /rate limit/i.test(msg)) return "Too many emails were sent. Please wait an hour, then try once.";
  if (/invalid login credentials/i.test(msg)) return "Email or password is wrong. If you haven't set a password yet, tap \"Forgot or set password\".";
  if (/email not confirmed/i.test(msg)) return "Please confirm your email first. Check your inbox for the confirmation email.";
  if (/already registered|already exists/i.test(msg)) return "That email already has an account. Sign in, or tap \"Forgot or set password\".";
  if (/password/i.test(msg)) return msg;
  return "Something went wrong. Please try again.";
}

export function LoginForm({ notice, next, portal = "admin" }: { notice?: string; next?: string; portal?: "admin" | "partner" }) {
  const partner = portal === "partner";
  const home = partner ? "/partner/dashboard" : "/admin";
  const setPasswordPath = partner ? "/partner/set-password" : "/admin/set-password";
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<null | "link" | "forgot" | "signup">(null);
  const ready = hasSupabase();
  const e = () => email.trim().toLowerCase();
  const callback = (next: string) => `${window.location.origin}/admin/auth/callback?next=${encodeURIComponent(next)}`;

  function switchTo(m: Mode) { setMode(m); setError(undefined); setSent(null); setCode(""); setPassword(""); setPassword2(""); }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setError(undefined);
    if (!validEmail(e())) return setError("Please enter a valid email.");
    const sb = browserClient();
    setBusy(true);
    try {
      if (mode === "password") {
        if (!password) return setError("Please enter your password.");
        const { error } = await sb.auth.signInWithPassword({ email: e(), password });
        if (error) return setError(friendly(error.message, error.status));
        return goToDashboard(next ?? home);
      }
      if (mode === "signup") {
        if (name.trim().length < 2) return setError("Please enter your full name.");
        if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
        if (password !== password2) return setError("The two passwords don't match.");
        const { data, error } = await sb.auth.signUp({ email: e(), password, options: { emailRedirectTo: callback(home), data: partner ? { full_name: name.trim(), account_type: "partner" } : { full_name: name.trim() } } });
        if (error) return setError(friendly(error.message, error.status));
        if (data.user && data.user.identities?.length === 0) return setError(friendly("already registered"));
        return setSent("signup");
      }
      if (mode === "forgot") {
        const { error } = await sb.auth.resetPasswordForEmail(e(), { redirectTo: callback(setPasswordPath) });
        if (error) return setError(friendly(error.message, error.status));
        return setSent("forgot");
      }
      const { error } = await sb.auth.signInWithOtp({ email: e(), options: { emailRedirectTo: callback(home), shouldCreateUser: false } });
      if (error) return setError(friendly(error.message, error.status));
      setSent("link");
    } finally {
      setBusy(false);
    }
  }

  // A 6-digit code from the email works in any browser and inside the home-screen app.
  async function verify(ev: React.FormEvent) {
    ev.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 6) return setError("Please enter the code from the email.");
    setBusy(true);
    const { error } = await browserClient().auth.verifyOtp({ email: e(), token, type: sent === "forgot" ? "recovery" : "email" });
    setBusy(false);
    if (error) return setError("That code didn't work. Check it, or request a new email.");
    goToDashboard(sent === "forgot" ? setPasswordPath : next ?? home);
  }

  const titles: Record<Mode, string> = partner
    ? { password: "Moving Partner sign in", link: "Sign in with an email link", forgot: "Forgot or set password", signup: "Create your partner login" }
    : { password: "SAM Office sign in", link: "Sign in with an email link", forgot: "Forgot or set password", signup: "Create a staff account" };
  const btn = "w-full rounded-full bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60";
  const linkBtn = "font-semibold text-brand-blue underline";

  return (
    <div className="px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-10">
      <div className="mx-auto mt-6 max-w-md space-y-4 rounded-2xl border-2 border-neutral-200 bg-white p-6 shadow-sm">
        <Image src="/icons/admin-192.png" alt="Sweet as Mover" width={72} height={72} className="mx-auto h-18 w-18 rounded-2xl" priority />
        <h1 className="text-center text-2xl font-black">{titles[mode]}</h1>
        {notice && mode === "password" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{notice}</p>}
        {!ready ? (
          <p>The database isn&apos;t connected to this website yet.</p>
        ) : sent === "signup" ? (
          <div className="space-y-3" role="status">
            <p>Nearly there. We&apos;ve emailed <strong>{e()}</strong> a link to confirm your address.</p>
            <p>{partner ? "After you confirm, sign in to see your application status." : "After you confirm, the owner needs to approve your account before you can see the dashboard."}</p>
            <button type="button" onClick={() => switchTo("password")} className={linkBtn}>Back to sign in</button>
          </div>
        ) : sent ? (
          <div className="space-y-3">
            <p role="status">
              {sent === "forgot" ? "If that email has an account, we've sent a link to set a new password." : "Check your email for a sign-in link."}{" "}
              Open the link in this same browser, or type the 6-digit code from the email (if it has one) below.
            </p>
            <form onSubmit={verify} className="space-y-3">
              <TextField label="Code from the email" value={code} onChange={setCode} inputMode="numeric" autoComplete="one-time-code" />
              <button type="submit" disabled={busy} className={btn}>{busy ? "Checking…" : "Continue with code"}</button>
            </form>
            {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
            <button type="button" onClick={() => switchTo("password")} className={linkBtn}>Back to sign in</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            {mode === "signup" && <TextField label="Full name" value={name} onChange={setName} autoComplete="name" required />}
            <TextField label="Email" type="email" value={email} onChange={setEmail} required autoComplete="email" />
            {(mode === "password" || mode === "signup") && (
              <TextField label={mode === "signup" ? "Choose a password" : "Password"} type="password" value={password} onChange={setPassword}
                autoComplete={mode === "signup" ? "new-password" : "current-password"} required
                hint={mode === "signup" ? `At least ${MIN_PASSWORD} characters. Don't reuse a password from another site.` : undefined} />
            )}
            {mode === "signup" && <TextField label="Type the password again" type="password" value={password2} onChange={setPassword2} autoComplete="new-password" required />}
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
            <button type="submit" disabled={busy} className={btn}>
              {busy ? "Please wait…" : mode === "password" ? "Sign in" : mode === "signup" ? "Create account" : mode === "forgot" ? "Email me a link" : "Email me a sign-in link"}
            </button>
            <div className="flex flex-col gap-2 text-sm">
              {mode !== "password" && <button type="button" onClick={() => switchTo("password")} className={`${linkBtn} text-left`}>Sign in with password</button>}
              {mode !== "forgot" && <button type="button" onClick={() => switchTo("forgot")} className={`${linkBtn} text-left`}>Forgot or set password</button>}
              {mode !== "link" && <button type="button" onClick={() => switchTo("link")} className={`${linkBtn} text-left`}>Email me a sign-in link instead</button>}
              {mode !== "signup" && <button type="button" onClick={() => switchTo("signup")} className={`${linkBtn} text-left`}>{partner ? "Applied already? Create your login" : "New staff? Create an account"}</button>}
              {partner && <a href="/become-a-partner/apply" className={linkBtn}>Not a partner yet? Apply to become a partner</a>}
            </div>
          </form>
        )}
      </div>
      {!partner && <details className="mx-auto mt-4 max-w-md rounded-xl bg-white p-4 text-sm shadow-sm">
        <summary className="cursor-pointer font-semibold">Add SAM Office to your phone&apos;s home screen</summary>
        <p className="mt-2"><strong>iPhone (Safari):</strong> tap the Share button, then <em>Add to Home Screen</em>.</p>
        <p className="mt-1"><strong>Android (Chrome):</strong> tap the ⋮ menu, then <em>Add to Home screen</em> or <em>Install app</em>.</p>
      </details>}
    </div>
  );
}

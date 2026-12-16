"use client";
import Link from "next/link";
import { TextField } from "./Fields";

export type Contact = { name: string; email: string; phone: string; notes: string };
export const emptyContact: Contact = { name: "", email: "", phone: "", notes: "" };

export function validateContact(c: Contact): Partial<Record<keyof Contact, string>> {
  const e: Partial<Record<keyof Contact, string>> = {};
  if (!c.name.trim()) e.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) e.email = "Please enter a valid email, like name@example.co.nz.";
  if (c.phone.replace(/[^\d]/g, "").length < 8) e.phone = "Please enter a phone number we can call or text.";
  return e;
}

export function ContactFields({ value, onChange, errors, notesLabel = "Notes for the team" }: {
  value: Contact; onChange: (c: Contact) => void; errors: Partial<Record<keyof Contact, string>>; notesLabel?: string;
}) {
  const set = (k: keyof Contact) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="Full name" value={value.name} onChange={set("name")} required autoComplete="name" error={errors.name} />
      <TextField label="Mobile" type="tel" inputMode="tel" value={value.phone} onChange={set("phone")} required autoComplete="tel" error={errors.phone} />
      <div className="sm:col-span-2">
        <TextField label="Email" type="email" value={value.email} onChange={set("email")} required autoComplete="email" error={errors.email} />
      </div>
      <div className="sm:col-span-2">
        <TextField label={notesLabel} value={value.notes} onChange={set("notes")} multiline />
      </div>
      <p className="text-xs text-neutral-600 sm:col-span-2">We use your details to quote and arrange your move. See our <Link href="/privacy" target="_blank" className="underline">privacy page</Link>.</p>
    </div>
  );
}

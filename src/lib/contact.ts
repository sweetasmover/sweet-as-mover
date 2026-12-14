// Contact form: checks shared by the form, the server action and tests.
export const CONTACT_TOPICS = [
  { value: "general", label: "General question" },
  { value: "quote", label: "Quote for a move" },
  { value: "booking", label: "An existing booking" },
  { value: "partner", label: "Becoming a Moving Partner" },
  { value: "other", label: "Something else" },
] as const;

export type ContactInput = { name: string; email: string; phone: string; topic: string; message: string; website: string; elapsedMs: number };

export function contactErrors(c: ContactInput): Record<string, string> {
  const e: Record<string, string> = {};
  if (!c.name.trim()) e.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) e.email = "Please enter a valid email so we can reply.";
  if (c.phone.trim() && !/^\+?[\d\s()-]{6,20}$/.test(c.phone.trim())) e.phone = "Please check the phone number.";
  if (c.message.trim().length < 5) e.message = "Please write a short message.";
  if (c.message.length > 4000) e.message = "Please keep your message under 4000 characters.";
  return e;
}

/** Likely spam: the hidden field was filled in, the form was sent impossibly fast, or the message is full of links. */
export function looksLikeSpam(c: ContactInput): boolean {
  if (c.website.trim()) return true;
  if (!(c.elapsedMs >= 3000)) return true;
  return (c.message.match(/https?:\/\//gi) ?? []).length > 3;
}

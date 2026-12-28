"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireOffice, type StaffSession } from "@/lib/admin/auth";
import { adminClient } from "@/lib/supabase/admin";
import { checkWording } from "@/lib/quotes/message";
import { mergeQuoteSettings } from "@/lib/quotes/defaults";
import { geocode, measureTrip } from "@/lib/quotes/geo";
import { generalSchema, instantSchema, templateSchema, type QuoteSettings } from "@/lib/quotes/schema";
import { checkCoverage, getQuoteSettings } from "@/lib/quotes/settings";

export type SettingsResult = { ok?: string; error?: string; id?: string };
const uuid = z.string().uuid();
const TEMPLATES = "/admin/settings/quote-templates";

async function ownerOrAdmin(): Promise<StaffSession> {
  const me = await requireOffice();
  if (!["owner", "admin"].includes(me.role)) throw new Error("Only the owner or an admin can change quotation settings.");
  return me;
}
/** Runs a save and turns anything that goes wrong into a plain message. */
async function attempt(f: (me: StaffSession) => Promise<SettingsResult>): Promise<SettingsResult> {
  const me = await requireOffice(); // outside the try: a redirect to sign in must pass through
  if (!["owner", "admin"].includes(me.role)) return { error: "Only the owner or an admin can change this." };
  try { return await f(me); } catch (e) { console.error("Quote settings failed", (e as Error).message); return { error: "Couldn't save. Refresh the page and try again." }; }
}
const issue = (e: z.ZodError) => `Please check: ${e.issues[0]?.path.join(" ") || "the form"}. ${e.issues[0]?.message ?? ""}`;

export async function saveTemplate(a: { id: string | null; updatedAt: string | null; isDefault: boolean; content: unknown }): Promise<SettingsResult> {
  return attempt(async (me) => {
    const p = templateSchema.safeParse(a.content);
    if (!p.success) return { error: issue(p.error) };
    const wording = checkWording(p.data.body);
    if (wording.length) return { error: wording[0] };
    const sb = adminClient(), row = { name: p.data.name, kind: p.data.kind, content: p.data, updated_by: me.userId, updated_at: new Date().toISOString() };
    let id = a.id && uuid.parse(a.id);
    if (id) {
      // Saved as not-default first, then made the default below, so there's never a clash between two defaults.
      const { data, error } = await sb.from("quote_templates").update({ ...row, is_default: false }).eq("id", id).eq("updated_at", a.updatedAt ?? "").select("id");
      if (error) throw error;
      if (!data?.length) return { error: "Someone else changed this template while you had it open. Refresh the page." };
    } else {
      const { data, error } = await sb.from("quote_templates").insert({ ...row, sort: 100 }).select("id").single();
      if (error) throw error;
      id = data.id as string;
    }
    if (a.isDefault) {
      await sb.from("quote_templates").update({ is_default: false }).eq("kind", p.data.kind).eq("is_default", true);
      const { error } = await sb.from("quote_templates").update({ is_default: true }).eq("id", id).eq("active", true);
      if (error) throw error;
    }
    await sb.from("audit_events").insert({ actor: me.userId, event: "quote_template_saved", data: { by: me.name, template: id, name: p.data.name } });
    revalidatePath(TEMPLATES);
    return { ok: "Template saved. Quotes already sent don't change.", id };
  });
}

export async function duplicateTemplate(id: string): Promise<SettingsResult> {
  return attempt(async (me) => {
    const sb = adminClient();
    const { data: t } = await sb.from("quote_templates").select("name, kind, content, sort").eq("id", uuid.parse(id)).single();
    if (!t) return { error: "That template no longer exists." };
    const name = `${t.name} (copy)`.slice(0, 80);
    const { data, error } = await sb.from("quote_templates").insert({ ...t, name, content: { ...(t.content as object), name }, updated_by: me.userId }).select("id").single();
    if (error) throw error;
    revalidatePath(TEMPLATES);
    return { ok: "Copied.", id: data.id };
  });
}

export async function setTemplateActive(id: string, active: boolean): Promise<SettingsResult> {
  return attempt(async (me) => {
    const { error } = await adminClient().from("quote_templates").update({ active, is_default: false, updated_by: me.userId, updated_at: new Date().toISOString() }).eq("id", uuid.parse(id));
    if (error) throw error;
    revalidatePath(TEMPLATES);
    return { ok: active ? "Template is back in use." : "Template archived. Quotes made with it don't change." };
  });
}

/** Adds a new version, built on the newest saved one so the two settings pages never undo each other. */
async function saveSettings(me: StaffSession, patch: Partial<QuoteSettings>) {
  const sb = adminClient();
  const { data } = await sb.from("quote_settings").select("settings").order("id", { ascending: false }).limit(1).maybeSingle();
  const { error } = await sb.from("quote_settings").insert({ settings: { ...mergeQuoteSettings(data?.settings), ...patch }, created_by: me.userId, created_by_name: me.name });
  if (error) throw error;
  updateTag("quote-settings");
}
export async function saveGeneral(input: unknown): Promise<SettingsResult> {
  return attempt(async (me) => {
    const p = generalSchema.safeParse(input);
    if (!p.success) return { error: p.error.issues[0]?.path[0] === "smsText" ? "The text message needs {link} in it, so the customer gets their quote." : issue(p.error) };
    if (p.data.deposit.required && !(p.data.deposit.mode === "percent" ? p.data.deposit.percent : p.data.deposit.cents)) return { error: "Enter the deposit, or untick it." };
    await saveSettings(me, { general: p.data });
    return { ok: "Saved. New quotes use this; quotes already sent don't change." };
  });
}
export async function saveInstant(input: unknown): Promise<SettingsResult> {
  return attempt(async (me) => {
    const p = instantSchema.safeParse(input);
    if (!p.success) return { error: ["baseLat", "baseLng"].includes(String(p.error.issues[0]?.path[0])) ? "The base location must be in New Zealand. Press Find on map, or check the numbers." : issue(p.error) };
    if (p.data.enabled && !p.data.moveTypes.length) return { error: "Choose at least one type of move, or switch instant quotes off." };
    await saveSettings(me, { instant: p.data });
    return { ok: "Saved. The website uses it straight away." };
  });
}
export async function findBase(address: string): Promise<{ lat?: number; lng?: number; error?: string }> {
  await ownerOrAdmin();
  const p = await geocode(z.string().max(200).parse(address));
  return p ?? { error: "Couldn't find that address. Check it, or type the latitude and longitude." };
}
/** Tries two addresses against the saved rules, exactly as the website does. */
export async function tryRoute(from: string, to: string): Promise<{ instant: boolean; reasons: string[]; km: string }> {
  await requireOffice();
  const list = z.array(z.string().trim().min(3).max(300)).parse([from, to]);
  const { instant: s } = await getQuoteSettings();
  const [c, t] = await Promise.all([checkCoverage("hourly", list, {}), measureTrip({ lat: s.baseLat, lng: s.baseLng }, list)]);
  const n = (k: number | null) => (k == null ? "not found" : `${Math.round(k)} km`);
  return { instant: c.instant, reasons: c.reasons, km: `Pickup is ${n(t.baseKm[0])} from base, drop-off ${n(t.baseKm[1])}. Drive ${t.driveKm == null ? "not measured" : `${t.estimated ? "about " : ""}${Math.round(t.driveKm)} km`}.` };
}

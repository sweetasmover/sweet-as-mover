import "server-only";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";

/**
 * Connection to the company's Xero. The owner connects it once; the website can then read and write sales invoices and
 * contacts, and read settings (accounts and invoice designs). It has no access to bank accounts, payroll or reports.
 */
const CLIENT_ID = (process.env.XERO_CLIENT_ID ?? "").trim();
const CLIENT_SECRET = (process.env.XERO_CLIENT_SECRET ?? "").trim();
const SCOPES = "offline_access accounting.invoices accounting.contacts accounting.settings.read";
const TOKEN_URL = "https://identity.xero.com/connect/token";

export const hasXeroConfig = () => Boolean(CLIENT_ID && CLIENT_SECRET && hasServiceKey());

export type XeroLink = {
  tenant_id: string; tenant_name: string | null; connection_id: string | null; refresh_token: string; access_token: string | null; access_expires_at: string | null;
  refreshing_at: string | null; sales_account_code: string; connected_by_name: string | null; connected_at: string; last_checked_at: string | null; last_error: string | null;
};

/** The message is safe to show in SAM Office. */
export class XeroError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

export function authUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({ response_type: "code", client_id: CLIENT_ID, redirect_uri: redirectUri, scope: SCOPES, state });
  return `https://login.xero.com/identity/connect/authorize?${q}`;
}

type Tokens = { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
const basic = () => `Basic ${Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64")}`;
async function tokenRequest(params: Record<string, string>): Promise<Tokens> {
  const res = await fetch(TOKEN_URL, {
    method: "POST", headers: { authorization: basic(), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params), cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  return (await res.json().catch(() => ({ error: `http_${res.status}` }))) as Tokens;
}
export const exchangeCode = (code: string, redirectUri: string) => tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri });

export async function revoke(refreshToken: string) {
  await fetch("https://identity.xero.com/connect/revocation", {
    method: "POST", headers: { authorization: basic(), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token: refreshToken }), cache: "no-store", signal: AbortSignal.timeout(10000),
  }).catch(() => {});
}

export type Connection = { id: string; authEventId: string; tenantId: string; tenantType: string; tenantName: string | null };
/** The Xero organisation picked during this sign-in. */
export async function pickedOrganisation(accessToken: string): Promise<Connection | null> {
  const res = await fetch("https://api.xero.com/connections", { headers: { authorization: `Bearer ${accessToken}`, accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!res.ok) return null;
  const orgs = ((await res.json()) as Connection[]).filter((c) => c.tenantType === "ORGANISATION");
  let event: string | undefined;
  try { event = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8")).authentication_event_id; } catch { /* use the only one */ }
  return orgs.find((c) => c.authEventId === event) ?? (orgs.length === 1 ? orgs[0] : null);
}

export async function getXeroLink(): Promise<XeroLink | null> {
  if (!hasServiceKey()) return null;
  const { data } = await adminClient().from("xero_link").select("*").eq("id", 1).maybeSingle();
  return (data as XeroLink | null) ?? null;
}
const expiry = (t: Tokens) => new Date(Date.now() + (t.expires_in ?? 1800) * 1000).toISOString();

export async function saveXeroLink(t: Tokens, org: Connection, by: { id: string; name: string }) {
  const { error } = await adminClient().from("xero_link").upsert({
    id: 1, tenant_id: org.tenantId, tenant_name: org.tenantName, connection_id: org.id, refresh_token: t.refresh_token, access_token: t.access_token,
    access_expires_at: expiry(t), refreshing_at: null, connected_by: by.id, connected_by_name: by.name, connected_at: new Date().toISOString(), last_error: null,
  });
  if (error) throw new Error("Couldn't save the Xero connection");
}
export const deleteXeroLink = async () => { await adminClient().from("xero_link").delete().eq("id", 1); };
export const noteXeroError = async (message: string | null) => { await adminClient().from("xero_link").update({ last_error: message }).eq("id", 1); };

/**
 * A working access token. Xero replaces the refresh token every time it is used, so only one request may refresh at a
 * time (refreshing_at is the lock) and the new pair is saved before anything else happens.
 */
export async function xeroAccess(): Promise<{ token: string; link: XeroLink }> {
  if (!hasXeroConfig()) throw new XeroError("Xero isn't set up on the server yet.");
  const sb = adminClient();
  for (let attempt = 0; attempt < 8; attempt++) {
    const link = await getXeroLink();
    if (!link) throw new XeroError("Xero isn't connected. Connect it under More, then Xero invoicing.");
    if (link.access_token && link.access_expires_at && Date.parse(link.access_expires_at) > Date.now() + 60_000) return { token: link.access_token, link };
    const stale = new Date(Date.now() - 30_000).toISOString();
    const { data: lock } = await sb.from("xero_link").update({ refreshing_at: new Date().toISOString() }).eq("id", 1)
      .or(`refreshing_at.is.null,refreshing_at.lt.${stale}`).select("refresh_token").maybeSingle();
    if (!lock) { await new Promise((r) => setTimeout(r, 1000)); continue; }
    let t: Tokens;
    try { t = await tokenRequest({ grant_type: "refresh_token", refresh_token: lock.refresh_token as string }); } catch { t = { error: "unreachable" }; }
    if (!t.access_token || !t.refresh_token) {
      const message = t.error === "invalid_grant" ? "The Xero sign-in has expired or was removed. Connect Xero again." : "Couldn't reach Xero. Try again in a minute.";
      await sb.from("xero_link").update({ refreshing_at: null, last_error: message }).eq("id", 1);
      throw new XeroError(message);
    }
    const next = { refresh_token: t.refresh_token, access_token: t.access_token, access_expires_at: expiry(t), refreshing_at: null };
    const { error } = await sb.from("xero_link").update(next).eq("id", 1);
    if (error) throw new XeroError("Couldn't save the Xero sign-in. Try again in a minute.");
    return { token: t.access_token, link: { ...link, ...next } };
  }
  throw new XeroError("Xero is busy. Try again in a minute.");
}

type Problem = { Message?: string; Detail?: string; Elements?: { ValidationErrors?: { Message?: string }[] }[] };
export async function xero<T>(method: "GET" | "POST" | "PUT", path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
  const { token, link } = await xeroAccess();
  const send = () => fetch(`https://api.xero.com/api.xro/2.0${path}`, {
      method, cache: "no-store", signal: AbortSignal.timeout(15000),
      headers: {
        authorization: `Bearer ${token}`, "xero-tenant-id": link.tenant_id, accept: "application/json",
        ...(body ? { "content-type": "application/json" } : {}), ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  // If the answer to a write gets lost, the same key makes a second try safe: Xero returns the first result again.
  const res = await send().catch((e) => { if (idempotencyKey) return send(); throw e; })
    .catch(() => { throw new XeroError("Xero didn't answer. Check Xero before trying again."); });
  if (res.status === 204) return null as T;
  const data = (await res.json().catch(() => null)) as (T & Problem) | null;
  if (res.ok) return data as T;
  const reason = data?.Elements?.flatMap((e) => e.ValidationErrors ?? []).map((v) => v.Message).filter(Boolean).join(" ") || data?.Detail || data?.Message || "";
  console.error("Xero answered", res.status, path.split("?")[0], reason);
  if (res.status === 401 || res.status === 403) throw new XeroError("Xero refused access. Connect Xero again.", res.status);
  if (res.status === 429) throw new XeroError("Xero's limit was reached. Try again later.", 429);
  throw new XeroError(`Xero said: ${reason || `error ${res.status}`}`.slice(0, 300), res.status);
}

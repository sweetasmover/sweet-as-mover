import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AlertTriangle, FileText, Plus, Receipt, RefreshCw, Unlink } from "lucide-react";
import { Card, PageHeader, PageSkeleton, btn, field } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { getXeroLink, hasXeroConfig, xero } from "@/lib/xero/client";
import type { InvoiceTemplate } from "@/lib/xero/invoice";
import { addTemplate, checkNow, disconnectXero, saveAccount, saveTemplate } from "./actions";

export const metadata: Metadata = { title: "Xero invoicing", robots: { index: false } };
const NOTICES: Record<string, [ok: boolean, text: string]> = {
  connected: [true, "Xero is connected. You can now send invoices from a booking."], saved: [true, "Saved."], added: [true, "Template added at the bottom. Edit it, tick Show on bookings, then save."],
  checked: [true, "Payments checked."], problem: [false, "The check didn't finish. The reason is below."], disconnected: [true, "Disconnected. Invoices already made stay in Xero."],
  cancelled: [false, "Xero sign-in was cancelled."], expired: [false, "That sign-in took too long or was opened in another browser. Try again."], failed: [false, "Couldn't connect to Xero. Try again in a minute."],
  org: [false, "Couldn't tell which Xero business you picked. Connect again and choose just one."], setup: [false, "Xero isn't set up on the server yet."], role: [false, "Only the owner or an admin can change this."],
  invalid: [false, "Not saved. Check every box is filled in."],
};
const when = (iso: string) => new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const USE: Record<string, string> = { standard: "Suggested for standard moves", inter_island: "Suggested for inter-island moves", up_front: "Suggested for helper hire and last-minute jobs", balance: "Suggested after the move" };

async function Content({ searchParams }: { searchParams: Promise<{ x?: string }> }) {
  await connection();
  const [me, sp, link, sb] = await Promise.all([requireOffice(), searchParams, getXeroLink(), userClient()]);
  const canManage = ["owner", "admin"].includes(me.role);
  const ready = hasXeroConfig();
  const { data } = await sb.from("invoice_templates").select("*").order("sort").order("updated_at");
  const templates = (data ?? []) as InvoiceTemplate[];
  let accounts: { Code: string; Name: string }[] = [];
  let themes: { BrandingThemeID: string; Name: string }[] = [];
  if (ready && link) {
    [accounts, themes] = await Promise.all([
      xero<{ Accounts: typeof accounts }>("GET", `/Accounts?where=${encodeURIComponent('Class=="REVENUE" AND Status=="ACTIVE"')}`).then((r) => r.Accounts.filter((a) => a.Code)).catch(() => []),
      xero<{ BrandingThemes: typeof themes }>("GET", "/BrandingThemes").then((r) => r.BrandingThemes).catch(() => []),
    ]);
  }
  const notice = sp.x ? NOTICES[sp.x] : undefined;
  const label = "block text-sm font-medium text-slate-700";
  return (
    <div className="space-y-5">
      {notice && <p role="status" className={`rounded-lg px-4 py-3 text-sm ${notice[0] ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>{notice[1]}</p>}
      <Card title="Connection" icon={Receipt}>
        {!ready ? <p className="text-sm text-slate-700">The website needs its Xero keys before it can connect. Add XERO_CLIENT_ID and XERO_CLIENT_SECRET in Vercel, then redeploy.</p>
          : !link ? (
            <div className="space-y-3 text-sm text-slate-700">
              <p>Not connected. Connect once, then send deposit and balance invoices from any booking.</p>
              {canManage ? <a href="/admin/xero/connect" className={btn.primary}>Connect Xero</a> : <p className="text-slate-500">Ask the owner or an admin to connect it.</p>}
              <p className="text-xs text-slate-500">The website can create and read sales invoices and contacts. It can&apos;t see your bank accounts, payroll or reports.</p>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-slate-700">
              <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-3">
                <div><dt className="text-xs text-slate-500">Xero business</dt><dd className="font-medium text-slate-900">{link.tenant_name}</dd></div>
                <div><dt className="text-xs text-slate-500">Connected</dt><dd>{when(link.connected_at)}{link.connected_by_name ? ` by ${link.connected_by_name}` : ""}</dd></div>
                <div><dt className="text-xs text-slate-500">Payments last checked</dt><dd>{link.last_checked_at ? when(link.last_checked_at) : "Not yet"}</dd></div>
              </dl>
              {link.last_error && <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-900"><AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{link.last_error}</p>}
              {canManage && accounts.length > 0 && (
                <form action={saveAccount} className="flex flex-wrap items-end gap-2">
                  <label className={label}>Record moving income in<select name="account" defaultValue={link.sales_account_code} className={`${field} mt-1`}>{accounts.map((a) => <option key={a.Code} value={a.Code}>{a.Name} ({a.Code})</option>)}</select></label>
                  <button className={btn.secondary}>Save</button>
                </form>
              )}
              <div className="flex flex-wrap gap-2">
                <form action={checkNow}><button className={btn.secondary}><RefreshCw aria-hidden className="h-4 w-4" />Check payments now</button></form>
                {canManage && <a href="/admin/xero/connect" className={btn.secondary}>Reconnect</a>}
                {canManage && <form action={disconnectXero}><button className={btn.danger}><Unlink aria-hidden className="h-4 w-4" />Disconnect</button></form>}
              </div>
            </div>
          )}
      </Card>

      <Card title="Invoice templates" icon={FileText} actions={canManage && <form action={addTemplate}><button className={btn.secondary}><Plus aria-hidden className="h-4 w-4" />Add</button></form>}>
        <p className="mb-3 text-sm text-slate-600">These are the choices on each booking. You can change the amount and due date each time before sending.</p>
        <div className="space-y-2">
          {templates.map((t) => (
            <details key={t.id} className="rounded-lg border border-slate-200">
              <summary className="cursor-pointer px-3 py-2.5 text-sm"><span className="font-semibold text-slate-900">{t.name}</span>{!t.active && <span className="ml-2 text-xs text-slate-500">hidden</span>}{t.use_for && <span className="ml-2 text-xs text-slate-500">{USE[t.use_for]}</span>}</summary>
              <form action={saveTemplate} className="space-y-3 border-t border-slate-100 p-3">
                <fieldset disabled={!canManage} className="space-y-3">
                  <input type="hidden" name="id" value={t.id} />
                  <label className={label}>Name<input name="name" required maxLength={80} defaultValue={t.name} className={`${field} mt-1`} /></label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className={label}>Type<select name="kind" defaultValue={t.kind} className={`${field} mt-1`}><option value="deposit">Deposit</option><option value="full">Full payment</option><option value="balance">Balance</option></select></label>
                    <label className={label}>Deposit %<input name="percent" type="number" min="1" max="100" required defaultValue={t.percent} className={`${field} mt-1`} /></label>
                    <label className={label}>Due after (days)<input name="due_days" type="number" min="0" max="60" required defaultValue={t.due_days} className={`${field} mt-1`} /></label>
                  </div>
                  <label className={label}>Wording on the invoice<textarea name="description" required rows={10} maxLength={3000} defaultValue={t.description} className={`${field} mt-1 font-mono text-xs`} /></label>
                  <p className="text-xs text-slate-500">Filled in for you: {"{service} {reference} {includes} {addresses} {phone} {date} {time} {total} {percent} {invoiced}"}</p>
                  <label className={label}>Message in the email<textarea name="email_note" rows={2} maxLength={600} defaultValue={t.email_note} className={`${field} mt-1`} /></label>
                  {themes.length > 0 ? <label className={label}>Xero invoice design<select name="branding_theme_id" defaultValue={t.branding_theme_id ?? ""} className={`${field} mt-1`}><option value="">Xero&apos;s default</option>{themes.map((x) => <option key={x.BrandingThemeID} value={x.BrandingThemeID}>{x.Name}</option>)}</select></label>
                    : <input type="hidden" name="branding_theme_id" value={t.branding_theme_id ?? ""} />}
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={t.active} className="h-4 w-4 accent-brand-blue" />Show on bookings</label>
                  {canManage && <button className={btn.primary}>Save template</button>}
                </fieldset>
              </form>
            </details>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function XeroPage({ searchParams }: PageProps<"/admin/xero">) {
  return (<>
    <PageHeader title="Xero invoicing" subtitle="Deposits, balances and invoice wording" back={{ href: "/admin/more", label: "More" }} />
    <Suspense fallback={<PageSkeleton />}><Content searchParams={searchParams as Promise<{ x?: string }>} /></Suspense>
  </>);
}

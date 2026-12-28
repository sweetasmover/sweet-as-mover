import type { Metadata } from "next";
import Link from "next/link";
import { PageSkeleton } from "@/components/admin/ui";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { formatNZD } from "@/lib/settings";
import { START_TIMES, formatNZDate } from "@/lib/dates";
import { ALL_STATUSES, statusLabels } from "@/lib/admin/labels";
import { AlertTriangle, CheckCircle2, ClipboardList, FilePlus2, Mail, MapPin, MessageSquare, Phone, Receipt, Truck } from "lucide-react";
import { Card, PageHeader, ServiceBadge, StatusBadge, TestBadge, btn, field } from "@/components/admin/ui";
import { addNote, approveQuote, assignResources, releaseResources, setMoveDate, updateStatus } from "../../actions";
import { after } from "next/server";
import { InvoiceForm, InvoiceList } from "@/components/admin/InvoiceForm";
import { todayNZ } from "@/lib/dates";
import { emailReady } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { tripType } from "@/lib/tripDistance";
import { getXeroLink, hasXeroConfig } from "@/lib/xero/client";
import { agreedFrom, suggestFor, xeroUrl, type BookingInvoice, type InvoiceFacts, type InvoiceTemplate } from "@/lib/xero/invoice";
import { checkPaymentsIfDue } from "@/lib/xero/invoices";
import { QuotePanel } from "@/components/admin/quotes/QuotePanel";
import { QUOTABLE, bookingQuoteStatus } from "@/lib/quotes/catalogue";
import { loadOffers } from "@/lib/quotes/server";
import { nzClock, parseRange, to24h } from "@/lib/admin/nzTime";

export const metadata: Metadata = { title: "Booking", robots: { index: false } };

const nzTime = (iso: string) =>
  new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

const DONE: Record<string, { ok: boolean; text: string }> = {
  confirmed: { ok: true, text: "Booking confirmed. No email was sent." },
  confirmed_sent: { ok: true, text: "Booking confirmed and the customer has been emailed." },
  confirmed_unsent: { ok: false, text: "Booking confirmed, but the email didn't send. Please contact the customer." },
  invoiced: { ok: true, text: "Invoice created in Xero. No email was sent." },
  invoiced_sent: { ok: true, text: "Invoice created in Xero and emailed to the customer." },
  invoiced_unsent: { ok: false, text: "The invoice is in Xero, but the email didn't send. Press Email again, or contact the customer." },
  resent: { ok: true, text: "Invoice emailed again." },
  cancelled: { ok: true, text: "Invoice cancelled in Xero. The customer wasn't told." },
  paid: { ok: true, text: "Paid. Xero has the payment." },
  unpaid: { ok: true, text: "No full payment in Xero yet. It shows once the bank payment is matched to the invoice." },
};

type Line = { label: string; cents: number | null; note?: string };

async function Detail({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ e?: string; x?: string }> }) {
  const [{ ref }, { e, x }, sb] = await Promise.all([params, searchParams, userClient()]);
  const reference = decodeURIComponent(ref);
  // Everything loads at once; row level security protects the data and requireOffice gates the page.
  const [, { data: b }, { data: vehicles }, { data: staff }, { data: res }, { data: templateRows }, xeroLink, emailOn, site] = await Promise.all([
    requireOffice(),
    sb.from("bookings")
      .select("*, customers(*), booking_stops(*), booking_items(*), quote_versions(*), booking_notes(*), audit_events(*), payments(*), booking_invoices(*)")
      .eq("reference", reference).maybeSingle(),
    sb.from("vehicles").select("id, name").eq("active", true).order("name"),
    sb.from("staff").select("id, full_name, role").eq("active", true).order("full_name"),
    sb.from("reservations").select("id, during, vehicles(name), staff(full_name), bookings!inner(reference)").eq("bookings.reference", reference).is("released_at", null),
    sb.from("invoice_templates").select("*").eq("active", true).order("sort"),
    getXeroLink(), emailReady(), getSite(),
  ]);
  if (!b) notFound();
  after(checkPaymentsIfDue);
  const offers = await loadOffers(b.id);
  const stops = [...b.booking_stops].sort((x: { position: number }, y: { position: number }) => x.position - y.position);
  const quotes = [...b.quote_versions].sort((x: { version: number }, y: { version: number }) => y.version - x.version);
  const latest = quotes[0];
  const details = b.details as Record<string, unknown>;
  const hoursGuess = Number(details.hours ?? details.hoursEstimate ?? 3);
  const startDefault = b.move_date ? `${b.move_date}T${to24h(b.start_time ?? "8:00 am")}` : "";
  const dateMode = String(details.dateMode ?? (b.date_flexible ? "flexible" : "specific"));
  const dateTo = typeof details.dateTo === "string" ? details.dateTo : null;
  const customerWants = dateMode === "asap" ? "As soon as possible"
    : dateMode === "between" && b.move_date && dateTo ? `Any day ${formatNZDate(b.move_date)} to ${formatNZDate(dateTo)}`
    : dateMode === "flexible" && b.move_date ? `Flexible, around ${formatNZDate(b.move_date)}` : null;
  const assigned = (res ?? []) as unknown as { id: string; during: string; vehicles: { name: string } | null; staff: { full_name: string } | null }[];

  const today = todayNZ();
  const invoices = ([...b.booking_invoices] as BookingInvoice[]).filter((i) => i.status !== "creating").sort((p, q) => q.created_at.localeCompare(p.created_at));
  const live = invoices.filter((i) => i.status !== "void");
  const facts: InvoiceFacts = {
    reference: b.reference, service: b.service, details, phone: b.customers?.phone ?? "", moveDate: b.move_date, startTime: b.start_time,
    stops: stops.map((s: { kind: string; address: string }) => ({ kind: s.kind, address: s.address })), totalCents: latest?.total_cents ?? null, agreed: agreedFrom(latest), invoicedCents: live.reduce((n, i) => n + i.amount_cents, 0),
  };
  const quoteStatus = bookingQuoteStatus(offers, today);
  const toConfirm = ["request", "needs_review", "quoted", "held"].includes(b.status);
  const canInvoice = ["confirmed", "in_progress", "completed"].includes(b.status);
  let repeat = false;
  if (toConfirm && b.customers?.email) {
    const { count } = await sb.from("bookings").select("id, customers!inner(email)", { count: "exact", head: true }).eq("customers.email", b.customers.email)
      .eq("is_test", false).in("status", ["confirmed", "in_progress", "completed"]).neq("id", b.id);
    repeat = !!count;
  }
  const templates = (templateRows ?? []) as InvoiceTemplate[];
  const hint = suggestFor({ service: b.service, interIsland: b.service !== "helpers" && tripType(facts.stops.map((s) => s.address)).interIsland, moveDate: b.move_date, totalCents: facts.totalCents, repeat }, today);
  // A deposit the customer already agreed to on a quotation comes before the usual suggestion.
  const agreed = facts.agreed, agreedPercent = agreed?.depositCents && facts.totalCents ? (agreed.depositCents / facts.totalCents) * 100 : 0;
  if (toConfirm && agreed) Object.assign(hint, { why: agreed.depositCents ? "Accepted quotation" : "Accepted quotation, no deposit" });
  const agreedTemplate = agreed?.depositCents ? templates.filter((t) => t.kind === "deposit").sort((p, q) => Math.abs(p.percent - agreedPercent) - Math.abs(q.percent - agreedPercent))[0] : undefined;
  const suggestedId = toConfirm && agreed ? agreedTemplate?.id ?? "" : (toConfirm ? templates.find((t) => t.use_for === hint.useFor) : templates.find((t) => t.kind === "balance"))?.id ?? "";
  const formProps = {
    bookingId: b.id, name: b.customers?.full_name ?? "", email: b.customers?.email ?? "", facts, suggestedId, connected: hasXeroConfig() && !!xeroLink, emailOn, isTest: b.is_test,
    today, phone: site.phone, used: live.map((i) => i.kind as string),
  };
  const upFront = live.find((i) => i.kind !== "balance");

  const tel = (b.customers?.phone ?? "").replace(/[^\d+]/g, "");
  const notesAndEvents = [
    ...b.booking_notes.map((n: { id: number; created_at: string; author_name: string; body: string }) => ({ at: n.created_at, k: `n${n.id}`, who: n.author_name, text: n.body, note: true })),
    ...b.audit_events.map((ev: { id: number; created_at: string; event: string; data: Record<string, unknown>; simulated: boolean }) => ({
      at: ev.created_at, k: `e${ev.id}`, who: ev.data?.by ? String(ev.data.by) : "System", note: false,
      text: `${ev.event.replaceAll("_", " ")}${ev.data?.to ? `: ${statusLabels[String(ev.data.to)]}` : ""}${ev.simulated ? " (test)" : ""}`,
    })),
  ].sort((x, y) => y.at.localeCompare(x.at));
  const fact = (label: string, value: React.ReactNode) => (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 font-semibold text-slate-900">{value}</p></div>
  );

  return (
    <>
      <PageHeader back={{ href: "/admin/bookings", label: "Bookings" }}
        title={b.customers?.full_name ?? b.reference}
        subtitle={<span className="flex flex-wrap items-center gap-2"><span className="font-mono">{b.reference}</span><StatusBadge status={b.status} /><ServiceBadge service={b.service} />{b.is_test && <TestBadge />}<span className="text-slate-400">· received {nzTime(b.created_at)}</span></span>}
        actions={<>
          {QUOTABLE.includes(b.status) && <Link href={`/admin/bookings/${b.reference}/quote/new`} className={`${btn.accent} w-full sm:w-auto`}><FilePlus2 aria-hidden className="h-4 w-4" />Create Quote Offer</Link>}
          {["request", "needs_review"].includes(b.status) && <a href={b.service === "fixed" ? "#approve" : "#confirm"} className={btn.primary}>{b.service === "fixed" ? "Approve price" : "Confirm booking"}</a>}
          {tel && <a href={`tel:${tel}`} className={btn.secondary}><Phone aria-hidden className="h-4 w-4" />Call</a>}
          {tel && <a href={`sms:${tel}`} className={btn.secondary}><MessageSquare aria-hidden className="h-4 w-4" />Text</a>}
          {b.customers?.email && <a href={`mailto:${b.customers.email}?subject=${encodeURIComponent(`Your Sweet as Mover booking ${b.reference}`)}`} className={btn.secondary}><Mail aria-hidden className="h-4 w-4" />Email</a>}
          <Link href={`/admin/dispatch/new?booking=${encodeURIComponent(b.reference)}`} className={btn.secondary}><Truck aria-hidden className="h-4 w-4" />Offer to a partner</Link>
        </>} />

      {x && DONE[x] && <p role="status" className={`mb-5 rounded-lg px-4 py-3 text-sm font-medium ${DONE[x].ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>{DONE[x].text}</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {fact("Move date", <>{b.move_date ? formatNZDate(b.move_date) : "Not set"}{customerWants && <span className="mt-0.5 block text-xs font-medium text-amber-700">Customer: {customerWants}</span>}</>)}
        {fact("Start", `${b.start_time ?? "TBC"}${b.date_flexible ? " (flexible)" : ""}`)}
        {fact("Price", <>{latest?.total_cents != null ? formatNZD(latest.total_cents) : "Quote needed"}{latest?.kind === "fixed_provisional" && <span className="ml-1 text-xs font-medium text-amber-700">provisional</span>}</>)}
        {fact("Deposit", upFront ? `${formatNZD(upFront.amount_cents)} · ${upFront.status === "paid" ? "paid" : "not paid"}` : b.payments.length ? "Recorded" : "None requested")}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] [&>*]:min-w-0">
        <div className="space-y-6">
          {b.review_reasons?.length > 0 && (
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div><p className="font-semibold text-amber-900">Check before confirming</p>
                <ul className="mt-1 list-disc pl-5 text-sm text-amber-900">{b.review_reasons.map((r: string) => <li key={r}>{r}</li>)}</ul></div>
            </div>
          )}

          <Card title="Route" icon={MapPin}>
            <ol className="relative space-y-4 border-l-2 border-dashed border-slate-200 pl-6">
              {stops.map((s: Record<string, string | boolean | string[]>, i: number) => (
                <li key={String(s.id)} className="relative">
                  <span aria-hidden className={`absolute -left-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white ${s.kind === "dropoff" ? "bg-brand-orange" : "bg-brand-blue"}`} />
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{s.kind === "pickup" ? `Pickup${stops.length > 2 ? ` ${i + 1}` : ""}` : s.kind === "dropoff" ? "Drop-off" : "Job address"}</p>
                  <p className="font-medium text-slate-900">{String(s.address)}</p>
                  {s.property_type && <p className="text-sm text-slate-600">{String(s.property_type)} · stairs: {String(s.stairs)}{s.lift ? " (lift)" : ""}{s.walk_distance ? ` · walk: ${String(s.walk_distance)}` : ""}{s.parking ? ` · parking: ${String(s.parking)}` : ""}</p>}
                  {(s.flags as string[])?.length > 0 && <p className="mt-1 flex flex-wrap gap-1">{(s.flags as string[]).map((f) => <span key={f} className="rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-800">{f}</span>)}</p>}
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Job details" icon={ClipboardList}>
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              {Object.entries(details).filter(([k]) => !["breakdown", "dateMode", "dateTo"].includes(k)).map(([k, v]) => (
                <div key={k}><dt className="text-slate-500">{humanKey(k)}</dt><dd className="font-semibold text-slate-900">{humanVal(v)}</dd></div>
              ))}
              {b.volume_m3 != null && <div><dt className="text-slate-500">Volume</dt><dd className="font-semibold text-slate-900">{b.volume_m3} m³</dd></div>}
              <div><dt className="text-slate-500">Source</dt><dd className="font-semibold capitalize text-slate-900">{b.source}</dd></div>
            </dl>
            {(b.notes || b.high_value_items) && (
              <div className="mt-4 space-y-2">
                {b.notes && <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm"><span className="font-semibold">Customer notes: </span>{b.notes}</p>}
                {b.high_value_items && <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm"><span className="font-semibold">High-value items: </span>{b.high_value_items}</p>}
              </div>
            )}
            {b.booking_items.length > 0 && (
              <div className="mt-5 overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2 font-medium">Item</th><th className="px-3 py-2 font-medium">Qty</th><th className="px-3 py-2 font-medium">Size</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {b.booking_items.map((i: { id: string; quantity: number; name: string; m3_each: number | null; dimensions_cm: string | null }) => (
                      <tr key={i.id}><td className="px-3 py-2">{i.name}{i.dimensions_cm ? <span className="block text-xs text-slate-500">{i.dimensions_cm} cm</span> : null}</td><td className="px-3 py-2">{i.quantity}</td><td className="px-3 py-2">{i.m3_each != null ? `${i.m3_each} m³ each` : <span className="text-amber-700">Unknown</span>}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <QuotePanel reference={b.reference} offers={offers} today={today} when={nzTime} open={QUOTABLE.includes(b.status)} />

          <Card title="Price history" icon={Receipt}>
            <ol className="space-y-3">
              {quotes.map((q: { id: string; version: number; kind: string; lines: Line[]; total_cents: number | null; deposit_cents: number | null; created_at: string }, i: number) => (
                <li key={q.id} className={`rounded-lg border p-3 text-sm ${i === 0 ? "border-brand-blue/30 bg-sky-50/50" : "border-slate-200"}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold text-slate-900">Version {q.version} · <span className="capitalize">{q.kind.replaceAll("_", " ")}</span>{i === 0 && <span className="ml-2 rounded bg-brand-blue px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Current</span>}</p>
                    <p className="text-base font-bold text-slate-900">{q.total_cents != null ? formatNZD(q.total_cents) : "No price yet"}</p>
                  </div>
                  <ul className="mt-2 space-y-0.5 text-slate-700">{q.lines.map((l) => <li key={l.label} className="flex justify-between gap-4"><span>{l.label}{l.note ? <span className="text-slate-500"> ({l.note})</span> : null}</span><span>{l.cents != null ? formatNZD(l.cents) : "on request"}</span></li>)}</ul>
                  <p className="mt-2 text-xs text-slate-500">{q.deposit_cents != null ? `Standard deposit would be ${formatNZD(q.deposit_cents)} · ` : ""}{nzTime(q.created_at)}</p>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Notes and activity" icon={MessageSquare}>
            <form action={addNote} className="flex gap-2">
              <input type="hidden" name="id" value={b.id} />
              <input name="body" required aria-label="Add a note" placeholder="Add an internal note (customers never see these)" className={field} />
              <button className={btn.primary}>Add</button>
            </form>
            <ul className="mt-4 space-y-3">
              {notesAndEvents.map((x) => (
                <li key={x.k} className="flex gap-3 text-sm">
                  <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${x.note ? "bg-brand-orange" : "bg-slate-300"}`} />
                  <div><p className={x.note ? "text-slate-900" : "capitalize text-slate-600"}>{x.text}</p><p className="text-xs text-slate-500">{x.who} · {nzTime(x.at)}</p></div>
                </li>
              ))}
              {notesAndEvents.length === 0 && <li className="text-sm text-slate-500">No notes yet.</li>}
            </ul>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {toConfirm && (
            <div id="confirm" className="scroll-mt-24"><Card title="Confirm booking" icon={CheckCircle2}>
              {facts.totalCents == null && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">There&apos;s no price yet. Create a quote offer or approve a price first so the customer sees it.</p>}
              {quoteStatus === "accepted" && b.status === "quoted" && <p className="mb-3 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-900">The customer accepted your quotation. {agreed?.depositCents ? `It asks for a ${formatNZD(agreed.depositCents)} deposit.` : "No deposit was asked for."}</p>}
              {["sent", "viewed", "draft"].includes(quoteStatus) && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">A quotation for this booking hasn&apos;t been accepted yet.</p>}
              <InvoiceForm key={`${b.status}-${facts.totalCents}-${facts.moveDate}-${live.length}`} mode="confirm" {...formProps} why={hint.why} templates={templates.filter((t) => t.kind !== "balance")} />
            </Card></div>
          )}
          {(invoices.length > 0 || canInvoice) && (
            <Card title="Invoices" icon={Receipt}>
              {b.status === "cancelled" && live.some((i) => i.status === "open") && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">This booking is cancelled but still has an unpaid invoice. Cancel it if it&apos;s no longer owed.</p>}
              {invoices.length > 0 && <InvoiceList bookingId={b.id} invoices={invoices.map((i) => ({ ...i, xeroUrl: i.xero_invoice_id ? xeroUrl(i.xero_invoice_id) : null }))} today={today} emailOn={emailOn} />}
              {canInvoice && (
                <details className={invoices.length ? "mt-4 border-t border-slate-100 pt-3" : ""} open={b.status === "completed" && !live.some((i) => i.kind !== "deposit")}>
                  <summary className="cursor-pointer text-sm font-semibold text-brand-blue">Send an invoice</summary>
                  <div className="mt-3"><InvoiceForm key={`i-${facts.totalCents}-${live.length}`} mode="invoice" {...formProps} templates={[...templates].sort((p, q) => Number(q.kind === "balance") - Number(p.kind === "balance"))} /></div>
                </details>
              )}
            </Card>
          )}

          <div id="status-card" className="scroll-mt-24"><Card title="Status">
            <form action={updateStatus} className="space-y-3">
              <input type="hidden" name="id" value={b.id} />
              <label className="sr-only" htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue={b.status} className={field}>
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
              </select>
              <button className={`${btn.secondary} w-full`}>Update status</button>
              <p className="text-xs text-slate-500">Changing the status here doesn&apos;t email the customer.</p>
            </form>
          </Card></div>

          <Card title="Moving date">
            {customerWants && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">Customer asked for: <strong>{customerWants}</strong>. Set the day you agree with them.</p>}
            <form action={setMoveDate} className="space-y-3">
              <input type="hidden" name="id" value={b.id} />
              <label className="block text-sm font-medium text-slate-700">Date<input name="date" type="date" required defaultValue={b.move_date ?? ""} className={`${field} mt-1`} /></label>
              <label className="block text-sm font-medium text-slate-700">Start time
                <select name="time" defaultValue={b.start_time && START_TIMES.includes(b.start_time) ? b.start_time : "8:00 am"} className={`${field} mt-1`}>
                  {START_TIMES.map((t) => <option key={t}>{t}</option>)}
                </select></label>
              <button className={`${btn.secondary} w-full`}>Save date</button>
            </form>
          </Card>

          <Card title="Truck and crew" icon={Truck}>
            {e === "clash" && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">Not saved: one of those is already booked or blocked at that time. Nothing was reserved.</p>}
            {e === "assign" && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">Couldn&apos;t save the assignment.</p>}
            {assigned.length > 0 ? (
              <div className="mb-3">
                <ul className="space-y-1.5 text-sm">{assigned.map((r) => {
                  const m = parseRange(r.during);
                  return <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2"><span className="font-medium text-emerald-900">{r.vehicles?.name ?? r.staff?.full_name}</span><span className="text-xs text-emerald-800">{m ? `${nzClock(m[0])} to ${nzClock(m[1])}` : ""}</span></li>;
                })}</ul>
                <form action={releaseResources} className="mt-2"><input type="hidden" name="id" value={b.id} /><button className={btn.danger}>Release all</button></form>
              </div>
            ) : <p className="mb-3 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">Nothing assigned yet.</p>}
            <form action={assignResources} className="space-y-3 border-t border-slate-100 pt-3">
              <input type="hidden" name="id" value={b.id} />
              <label className="block text-sm font-medium text-slate-700">Start (Christchurch time)<input name="start" type="datetime-local" required defaultValue={startDefault} className={`${field} mt-1`} /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm font-medium text-slate-700">Hours<input name="hours" type="number" step="0.25" min="0.25" defaultValue={hoursGuess} className={`${field} mt-1`} /></label>
                <label className="block text-sm font-medium text-slate-700">Buffer (min)<input name="buffer" type="number" step="5" min="0" defaultValue={30} className={`${field} mt-1`} /></label>
              </div>
              {b.service !== "helpers" && (
                <label className="block text-sm font-medium text-slate-700">Truck<select name="vehicle" className={`${field} mt-1`}><option value="">No truck</option>{vehicles?.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
              )}
              <fieldset className="text-sm"><legend className="font-medium text-slate-700">Crew</legend>
                <div className="mt-1 space-y-1">
                  {staff?.filter((s) => ["driver", "contractor", "owner", "admin", "office"].includes(s.role)).map((s) => (
                    <label key={s.id} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-50"><input type="checkbox" name="staff" value={s.id} className="h-4 w-4 accent-brand-blue" /> {s.full_name} <span className="text-xs capitalize text-slate-500">{s.role}</span></label>
                  ))}
                </div>
              </fieldset>
              <button className={`${btn.primary} w-full`}>Reserve</button>
            </form>
          </Card>

          {b.service !== "helpers" && (
            <div id="approve" className="scroll-mt-24"><Card title="Approve a fixed price">
              <form action={approveQuote} className="space-y-3">
                <input type="hidden" name="id" value={b.id} />
                <label className="block text-sm font-medium text-slate-700" htmlFor="total">Total (NZD)</label>
                <input id="total" name="total" type="number" min="1" step="0.01" required defaultValue={latest?.total_cents != null ? latest.total_cents / 100 : undefined} className={field} />
                <label className="block text-sm font-medium text-slate-700" htmlFor="reason">Reason for any change</label>
                <input id="reason" name="reason" className={field} />
                <button className={`${btn.accent} w-full`}>Approve as new version</button>
                <p className="text-xs text-slate-500">Earlier versions stay in the history. The customer isn&apos;t emailed until you confirm the booking.</p>
              </form>
            </Card></div>
          )}
        </aside>
      </div>
    </>
  );
}

const humanKey = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const humanVal = (v: unknown) => (typeof v === "boolean" ? (v ? "Yes" : "No") : v == null || v === "" ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v));

export default function BookingPage({ params, searchParams }: PageProps<"/admin/bookings/[ref]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Detail params={params} searchParams={searchParams as Promise<{ e?: string; x?: string }>} />
    </Suspense>
  );
}

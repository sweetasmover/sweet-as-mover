import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { formatNZD } from "@/lib/settings";
import { formatNZDate } from "@/lib/dates";
import { ALL_STATUSES, serviceLabels, statusColors, statusLabels } from "@/lib/admin/labels";
import { addNote, approveQuote, updateStatus } from "../../actions";

export const metadata: Metadata = { title: "Booking", robots: { index: false } };

const nzTime = (iso: string) =>
  new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

type Line = { label: string; cents: number | null; note?: string };

async function Detail({ params }: { params: Promise<{ ref: string }> }) {
  await requireOffice();
  const { ref } = await params;
  const sb = await userClient();
  const { data: b } = await sb.from("bookings")
    .select("*, customers(*), booking_stops(*), booking_items(*), quote_versions(*), booking_notes(*), audit_events(*), payments(*)")
    .eq("reference", decodeURIComponent(ref)).maybeSingle();
  if (!b) notFound();
  const stops = [...b.booking_stops].sort((x: { position: number }, y: { position: number }) => x.position - y.position);
  const quotes = [...b.quote_versions].sort((x: { version: number }, y: { version: number }) => y.version - x.version);
  const latest = quotes[0];
  const details = b.details as Record<string, unknown>;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div>
          <Link href="/admin" className="text-sm text-brand-blue underline">← All bookings</Link>
          <h1 className="mt-2 font-mono text-3xl font-black">{b.reference}</h1>
          <p className="mt-1">
            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColors[b.status]}`}>{statusLabels[b.status]}</span>
            <span className="ml-2">{serviceLabels[b.service]}</span>
            {b.is_test && <span className="ml-2 rounded bg-yellow-200 px-1 text-xs font-bold">TEST, NOT A REAL BOOKING</span>}
          </p>
        </div>

        {b.review_reasons?.length > 0 && (
          <section className="rounded-xl bg-amber-50 p-4">
            <h2 className="font-bold">Needs checking</h2>
            <ul className="list-disc pl-5 text-sm">{b.review_reasons.map((r: string) => <li key={r}>{r}</li>)}</ul>
          </section>
        )}

        <section className="rounded-xl border p-4">
          <h2 className="text-lg font-bold">Customer</h2>
          <p>{b.customers?.full_name}</p>
          <p><a className="text-brand-blue underline" href={`tel:${b.customers?.phone}`}>{b.customers?.phone}</a> · <a className="text-brand-blue underline" href={`mailto:${b.customers?.email}`}>{b.customers?.email}</a></p>
          {b.notes && <p className="mt-2 whitespace-pre-wrap rounded bg-neutral-50 p-2 text-sm"><strong>Customer notes:</strong> {b.notes}</p>}
          {b.high_value_items && <p className="mt-2 whitespace-pre-wrap rounded bg-neutral-50 p-2 text-sm"><strong>High-value items:</strong> {b.high_value_items}</p>}
        </section>

        <section className="rounded-xl border p-4">
          <h2 className="text-lg font-bold">Job</h2>
          <p>{b.move_date ? formatNZDate(b.move_date) : "No date"}{b.start_time ? `, preferred start ${b.start_time}` : ""}{b.date_flexible ? " (flexible)" : ""}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 text-sm sm:grid-cols-3">
            {Object.entries(details).filter(([k]) => k !== "breakdown").map(([k, v]) => (
              <div key={k}><dt className="text-neutral-600">{k}</dt><dd className="font-semibold">{String(v)}</dd></div>
            ))}
            {b.volume_m3 != null && <div><dt className="text-neutral-600">volume</dt><dd className="font-semibold">{b.volume_m3} m³</dd></div>}
          </dl>
          <ol className="mt-3 space-y-2">
            {stops.map((s: Record<string, string | boolean | string[]>) => (
              <li key={String(s.id)} className="rounded bg-neutral-50 p-2 text-sm">
                <strong>{s.kind === "pickup" ? "Pickup" : s.kind === "dropoff" ? "Drop-off" : "Job address"}:</strong> {String(s.address)}
                {s.property_type && <span className="block text-neutral-700">{String(s.property_type)} · stairs: {String(s.stairs)}{s.lift ? " (lift)" : ""} · walk: {String(s.walk_distance)} · {String(s.parking)}</span>}
                {(s.flags as string[])?.length > 0 && <span className="block font-semibold text-amber-800">Flags: {(s.flags as string[]).join(", ")}</span>}
              </li>
            ))}
          </ol>
          {b.booking_items.length > 0 && (
            <>
              <h3 className="mt-4 font-bold">Items</h3>
              <ul className="text-sm">{b.booking_items.map((i: { id: string; quantity: number; name: string; m3_each: number | null; dimensions_cm: string | null }) => (
                <li key={i.id}>{i.quantity} × {i.name}{i.m3_each != null ? ` (${i.m3_each} m³ each)` : " (size unknown)"}{i.dimensions_cm ? ` [${i.dimensions_cm} cm]` : ""}</li>
              ))}</ul>
            </>
          )}
        </section>

        <section className="rounded-xl border p-4">
          <h2 className="text-lg font-bold">Price history</h2>
          {quotes.map((q: { id: string; version: number; kind: string; lines: Line[]; total_cents: number | null; deposit_cents: number | null; created_at: string }) => (
            <div key={q.id} className="mt-3 rounded bg-neutral-50 p-3 text-sm">
              <p className="font-bold">Version {q.version}: {q.kind.replaceAll("_", " ")} · {q.total_cents != null ? formatNZD(q.total_cents) : "no price yet"}</p>
              <ul>{q.lines.map((l) => <li key={l.label}>{l.label}: {l.cents != null ? formatNZD(l.cents) : "price on request"}{l.note ? ` (${l.note})` : ""}</li>)}</ul>
              <p className="text-neutral-600">Deposit {formatNZD(q.deposit_cents)} · {nzTime(q.created_at)}</p>
            </div>
          ))}
        </section>

        <section className="rounded-xl border p-4">
          <h2 className="text-lg font-bold">Notes and activity</h2>
          <form action={addNote} className="mt-2 flex gap-2">
            <input type="hidden" name="id" value={b.id} />
            <input name="body" required aria-label="Add a note" placeholder="Add an internal note" className="flex-1 rounded-xl border-2 border-neutral-300 px-3 py-2" />
            <button className="rounded-full bg-brand-blue px-4 py-2 font-bold text-white">Add</button>
          </form>
          <ul className="mt-3 space-y-2 text-sm">
            {[...b.booking_notes.map((n: { id: number; created_at: string; author_name: string; body: string }) => ({ at: n.created_at, k: `n${n.id}`, text: `${n.author_name}: ${n.body}` })),
              ...b.audit_events.map((e: { id: number; created_at: string; event: string; data: Record<string, unknown>; simulated: boolean }) => ({ at: e.created_at, k: `e${e.id}`, text: `${e.event.replaceAll("_", " ")}${e.data?.to ? ` → ${statusLabels[String(e.data.to)]}` : ""}${e.data?.by ? ` by ${String(e.data.by)}` : ""}${e.simulated ? " (test)" : ""}` }))]
              .sort((x, y) => y.at.localeCompare(x.at))
              .map((x) => <li key={x.k}><span className="text-neutral-500">{nzTime(x.at)}</span> {x.text}</li>)}
          </ul>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border-2 border-brand-blue p-4">
          <p className="text-sm font-semibold uppercase text-brand-blue">Current price</p>
          <p className="text-3xl font-black">{latest?.total_cents != null ? formatNZD(latest.total_cents) : "Quote needed"}</p>
          <p className="text-sm">{latest?.kind.replaceAll("_", " ")}</p>
          <p className="mt-2 text-sm">Payments recorded: {b.payments.length === 0 ? "none" : b.payments.map((p: { amount_cents: number; status: string }) => `${formatNZD(p.amount_cents)} (${p.status})`).join(", ")}</p>
        </div>
        <form action={updateStatus} className="space-y-2 rounded-xl border p-4">
          <input type="hidden" name="id" value={b.id} />
          <label className="block font-semibold" htmlFor="status">Change status</label>
          <select id="status" name="status" defaultValue={b.status} className="w-full rounded-xl border-2 border-neutral-300 px-3 py-2">
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
          <button className="w-full rounded-full bg-brand-blue px-4 py-2 font-bold text-white">Save status</button>
        </form>
        {b.service !== "helpers" && (
          <form action={approveQuote} className="space-y-2 rounded-xl border p-4">
            <input type="hidden" name="id" value={b.id} />
            <p className="font-semibold">Approve a fixed price</p>
            <label className="block text-sm" htmlFor="total">Total (NZD)</label>
            <input id="total" name="total" type="number" min="1" step="0.01" required defaultValue={latest?.total_cents != null ? latest.total_cents / 100 : undefined}
              className="w-full rounded-xl border-2 border-neutral-300 px-3 py-2" />
            <label className="block text-sm" htmlFor="reason">Reason for any change</label>
            <input id="reason" name="reason" className="w-full rounded-xl border-2 border-neutral-300 px-3 py-2" />
            <button className="w-full rounded-full bg-brand-orange px-4 py-2 font-bold">Approve as new version</button>
            <p className="text-xs text-neutral-600">Earlier versions stay in the history. No email is sent yet.</p>
          </form>
        )}
      </aside>
    </div>
  );
}

export default function BookingPage({ params }: PageProps<"/admin/bookings/[ref]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

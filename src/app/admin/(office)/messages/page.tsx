import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Inbox, Mail, Phone } from "lucide-react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { Card, EmptyState, PageHeader, PageSkeleton, btn } from "@/components/admin/ui";
import { CONTACT_TOPICS } from "@/lib/contact";
import { ago } from "@/lib/admin/overview";
import { emailReady } from "@/lib/email";
import { setMessageStatus } from "./actions";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };

const TABS = [{ key: "new", label: "New" }, { key: "open", label: "All open" }, { key: "replied", label: "Replied" }, { key: "spam", label: "Spam" }];
const tone: Record<string, string> = { new: "bg-brand-orange/15 text-orange-800", read: "bg-slate-100 text-slate-700", replied: "bg-emerald-50 text-emerald-700", spam: "bg-red-50 text-red-700" };
const label: Record<string, string> = { new: "New", read: "Read", replied: "Replied", spam: "Spam" };

type Msg = { id: string; name: string; email: string; phone: string | null; topic: string; message: string; status: string; email_status: string; created_at: string };

async function List({ searchParams }: { searchParams: Promise<{ tab?: string; m?: string }> }) {
  await connection();
  const [, sp] = await Promise.all([requireOffice(), searchParams]);
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "new";
  const sb = await userClient();
  const { data } = await sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(300);
  const all = (data ?? []) as Msg[];
  const inTab = (m: Msg, t: string) => (t === "open" ? m.status === "new" || m.status === "read" : m.status === t);
  const only = sp.m ? all.find((m) => m.id === sp.m) : undefined; // opened from an alert email
  const rows = only ? [only] : all.filter((m) => inTab(m, tab));
  return (
    <>
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 text-sm">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/messages?tab=${t.key}`} aria-current={!only && t.key === tab ? "page" : undefined}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 font-medium ${!only && t.key === tab ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}>
            {t.label} <span className="ml-1 text-xs text-slate-500">{all.filter((m) => inTab(m, t.key)).length}</span>
          </Link>
        ))}
      </div>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((m) => {
            const topic = CONTACT_TOPICS.find((t) => t.value === m.topic)?.label ?? m.topic;
            const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: your message to Sweet as Mover`)}&body=${encodeURIComponent(`Kia ora ${m.name.split(" ")[0]},\n\n\n\n---\nYou wrote:\n${m.message}`)}`;
            const tel = m.phone?.replace(/[^\d+]/g, "");
            return (
              <Card key={m.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">{m.name}<span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${tone[m.status]}`}>{label[m.status]}</span></p>
                    <p className="text-sm text-slate-500">{topic} · {ago(m.created_at)} · {m.email}{m.phone ? ` · ${m.phone}` : ""}</p>
                  </div>
                  <span className="text-xs text-slate-400">{m.email_status === "sent" ? "Also emailed to you" : m.email_status === "failed" ? "The email copy didn't send" : "Not emailed (email not switched on)"}</span>
                </div>
                <p className="mt-3 whitespace-pre-line text-slate-800">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={reply} className={btn.primary}><Mail aria-hidden className="h-4 w-4" />Reply by email</a>
                  {tel && <a href={`tel:${tel}`} className={btn.secondary}><Phone aria-hidden className="h-4 w-4" />Call</a>}
                  {(["read", "replied", "spam", "new"] as const).filter((s) => s !== m.status).map((s) => (
                    <form key={s} action={setMessageStatus}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value={s} />
                      <button className={s === "spam" ? btn.danger : btn.secondary}>{s === "new" ? "Mark unread" : s === "read" ? "Mark read" : s === "replied" ? "Mark replied" : "Spam"}</button></form>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      ) : <Card><EmptyState icon={Inbox} title={tab === "new" ? "No new messages" : "Nothing here"}>Messages from the Contact page on your website appear here.</EmptyState></Card>}
    </>
  );
}

export default function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <>
      <PageHeader title="Messages" subtitle={emailReady() ? "From the Contact form. Each one is also emailed to you." : "From the Contact form on your website. Email copies start once email sending is switched on."} />
      <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams as Promise<{ tab?: string; m?: string }>} /></Suspense>
    </>
  );
}

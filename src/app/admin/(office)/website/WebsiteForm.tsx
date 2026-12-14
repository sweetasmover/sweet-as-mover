"use client";
import { useActionState } from "react";
import { SITE_LIMITS, type SiteConfig } from "@/lib/siteConfig";
import { saveSite, type SaveState } from "./actions";

function F({ name, label, def, hint, long, rows = 3, type = "text" }: { name: keyof SiteConfig | "note"; label: string; def: string; hint?: string; long?: boolean; rows?: number; type?: string }) {
  const max = name === "note" ? 300 : SITE_LIMITS[name];
  const cls = "mt-1 block w-full rounded-lg border border-slate-300 shadow-sm px-3 py-2 text-base";
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      {long ? <textarea name={name} defaultValue={def} maxLength={max} rows={rows} className={cls} />
        : <input name={name} defaultValue={def} maxLength={max} type={type} className={cls} />}
      {hint && <span className="mt-1 block text-xs text-slate-600">{hint}</span>}
    </label>
  );
}

export function WebsiteForm({ cfg, canEdit }: { cfg: SiteConfig; canEdit: boolean }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveSite, {});
  return (
    <form action={action} className="space-y-6">
      <fieldset disabled={!canEdit || pending} className="space-y-6">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Contact details</h2>
          <p className="text-sm text-slate-600">Shown in the footer of every page and on the Contact page.</p>
          <F name="phone" label="Phone" def={cfg.phone} type="tel" />
          <F name="email" label="Email" def={cfg.email} type="email" />
          <F name="address" label="Address" def={cfg.address} />
          <F name="hours" label="Opening hours (optional)" def={cfg.hours} long hint="For example: Mon to Sat, 7 am to 6 pm. Leave blank to hide." />
        </section>
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Homepage</h2>
          <F name="heroHeading" label="Main heading" def={cfg.heroHeading} />
          <F name="heroHighlight" label="Heading highlight (yellow, optional)" def={cfg.heroHighlight} hint="Shown straight after the main heading." />
          <F name="heroIntro" label="Intro text" def={cfg.heroIntro} long />
        </section>
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">About us page</h2>
          <F name="aboutHeading" label="Heading" def={cfg.aboutHeading} />
          <F name="aboutIntro" label="Intro" def={cfg.aboutIntro} long />
          <F name="aboutStory" label="Our story (optional)" def={cfg.aboutStory} long rows={12}
            hint="How the business started, who's behind it, what you care about. Leave a blank line between paragraphs. Leave empty to hide this section." />
          <F name="aboutServices" label="What we do (one service per line, optional)" def={cfg.aboutServices} long rows={8} />
          <F name="aboutPoints" label="Why move with us (one point per line)" def={cfg.aboutPoints} long rows={7}
            hint="Write “Title – detail” to show the title in bold. Only include things that are true and you're happy to stand behind." />
          <F name="aboutMission" label="Our mission (optional)" def={cfg.aboutMission} long />
          <F name="aboutPromise" label="Our promise (optional)" def={cfg.aboutPromise} long />
        </section>
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Customer reviews page</h2>
          <p className="text-sm text-slate-600">Add the reviews themselves under Reviews in the menu.</p>
          <F name="reviewsIntro" label="Intro" def={cfg.reviewsIntro} long />
          <F name="googleReviewUrl" label="Google review link (optional)" def={cfg.googleReviewUrl} type="url"
            hint="Your Google Business 'Ask for reviews' link, e.g. https://g.page/r/... Shows a 'Leave us a review' button. Leave blank to hide." />
        </section>
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">Other wording</h2>
          <F name="footerTagline" label="Footer tagline" def={cfg.footerTagline} long />
          <F name="contactIntro" label="Contact page intro" def={cfg.contactIntro} long />
          <F name="announcement" label="Announcement banner (optional)" def={cfg.announcement} long
            hint="A short message across the top of every page, such as holiday hours. Leave blank to hide." />
        </section>
        <F name="note" label="What changed? (optional, for your records)" def="" />
        {canEdit ? (
          <button type="submit" className="w-full rounded-lg bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60 sm:w-auto">
            {pending ? "Saving…" : "Save and update website"}
          </button>
        ) : <p className="text-sm text-slate-600">Only the owner or an admin can change these.</p>}
      </fieldset>
      {state.ok && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 font-semibold text-green-800">Saved. The website now shows the new details.</p>}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-800">{state.error}</p>}
    </form>
  );
}

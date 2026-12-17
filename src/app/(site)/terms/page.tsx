import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms that apply when you book a move, labour-only help or storage with Sweet as Mover.",
};

const h2 = "mt-10 text-2xl font-black text-brand-ink";
const h3 = "mt-6 text-lg font-extrabold text-brand-ink";
const p = "mt-2";
const ul = "mt-2 list-disc space-y-1 pl-5";
const a = "font-semibold text-brand-blue underline";

const sections: [string, string][] = [
  ["booking", "1. Your booking"],
  ["price", "2. What the price covers"],
  ["quotes", "3. Fixed quotes, estimates and hourly work"],
  ["risk-summary", "4. Carrier's risk at a glance"],
  ["inventory", "5. Inventory and changes to the job"],
  ["access", "6. Access and site safety"],
  ["packing", "7. Packing and restricted items"],
  ["timing", "8. Shared loads, backloads and delays"],
  ["handover", "9. Handover and waiting time"],
  ["storage", "10. Storage and redelivery"],
  ["payment", "11. Deposit and balance"],
  ["you-cancel", "12. If you cancel or reschedule"],
  ["we-cancel", "13. If we cancel, or payment is overdue"],
  ["liability", "14. Liability and insurance"],
  ["claims", "15. Claims and resolving problems"],
  ["privacy", "16. Your personal information"],
];

export default async function TermsPage() {
  const site = await getSite();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 text-neutral-800">
      <h1 className="text-4xl font-black text-brand-ink">Terms and conditions</h1>
      <p className="mt-4 text-lg">
        These terms are between Sweet as Boba Limited, trading as Sweet as Mover, of Christchurch, New Zealand (&quot;we&quot;, &quot;us&quot;), and the
        person or business booking our services (&quot;you&quot;). Please read them with your quote before you accept it.
      </p>

      <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
        <p className="font-extrabold text-brand-ink">The key points</p>
        <ul className={ul}>
          <li>A quote doesn&apos;t hold a date. Your booking is confirmed when we confirm it in writing after you accept and pay any deposit.</li>
          <li>Unless your quote says otherwise, the deposit is 20% of the quoted total and the balance is due on completion.</li>
          <li>We move goods at <strong>limited carrier&apos;s risk</strong>: our liability is usually capped at $2,000 per unit of goods. This is not insurance. Check your own cover, especially for valuable items (<a className={a} href="#liability">section 14</a>).</li>
          <li>Tell us about stairs, long carries, heavy or valuable items and anything hazardous before you accept the quote.</li>
          <li>Report damage or loss in writing within 30 days of delivery (<a className={a} href="#claims">section 15</a>).</li>
          <li>Nothing in these terms takes away your rights under the Consumer Guarantees Act 1993 or the Fair Trading Act 1986.</li>
        </ul>
      </div>

      <nav aria-label="Sections" className="mt-8">
        <p className="font-extrabold text-brand-ink">Contents</p>
        <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          {sections.map(([id, label]) => (
            <li key={id}><a className="text-brand-blue underline" href={`#${id}`}>{label}</a></li>
          ))}
        </ol>
      </nav>

      <h2 className={h2}>Booking and pricing</h2>

      <h3 id="booking" className={h3}>1. Your booking</h3>
      <p className={p}>
        For a direct booking, accept the quote in writing (email, text or our online form) and pay any deposit shown. We confirm the booking in
        writing once both are done. A quote on its own does not reserve a date. Prices shown on this website are estimates until we review your
        details and confirm them.
      </p>
      <p className={p}>
        If you book through a platform such as Wise Move, that platform&apos;s acceptance, payment and cancellation rules apply. These terms apply
        to a platform booking only if they were given to you before you accepted, and only where they are consistent with the platform&apos;s
        rules.
      </p>
      <p className={p}>
        Our agreement is made up of the accepted quote, your inventory, these terms and any later changes we both agree in writing. Specific
        details agreed for your job take priority over these general terms, subject to the law. If we update these terms later, the changes
        won&apos;t apply to a booking already confirmed. By booking, you confirm you have authority to arrange the move and to give us access to
        the goods.
      </p>

      <h3 id="price" className={h3}>2. What the price covers</h3>
      <p className={p}>
        Prices are in New Zealand dollars and include GST, unless a business quote clearly says otherwise. A standard full move covers the agreed
        crew, loading, transport, normal furniture protection (blankets and wrap), unloading and safe placement at the agreed addresses. A fixed
        inter-island price includes the ferry crossing unless the quote lists it separately.
      </p>
      <p className={p}>
        Packing, packing materials, dismantling, reassembly, specialist lifting, storage, extra stops and connecting appliances are included only
        if they are listed on your quote. A labour-only booking covers the agreed tasks at the site. Whoever provides the transport is
        responsible for the vehicle and driver, but we remain responsible for our own work.
      </p>

      <h3 id="quotes" className={h3}>3. Fixed quotes, estimates and hourly work</h3>
      <p className={p}>
        A <strong>fixed price</strong> covers the agreed item list and the access conditions you described. If we misjudge the job on a fixed
        quote, that&apos;s our cost, not yours. An <strong>estimate</strong> is a guide only. If it looks like a job will run over, we will tell
        you promptly and get your approval before going beyond the agreed scope or spending limit.
      </p>
      <p className={p}>
        For <strong>hourly work</strong>, your quote will show the hourly rate, crew size, minimum time, billing increments, and when the clock
        starts and stops. Travel from our depot and back (&quot;yard to yard&quot;) is charged only if the quote says so, timed from leaving the
        named depot to returning, without unrelated stops. We record the time worked and don&apos;t charge for delays we cause.
      </p>

      <h3 id="risk-summary" className={h3}>4. Carrier&apos;s risk at a glance</h3>
      <p className={p}>
        Where the Contract and Commercial Law Act 2017 applies, we carry your goods at <strong>limited carrier&apos;s risk</strong>. Our
        liability is then usually limited to $2,000 per unit of goods. This is not replacement insurance. Please read{" "}
        <a className={a} href="#liability">section 14</a> before booking, especially if you are moving valuable items.
      </p>

      <h2 className={h2}>Preparing for your move</h2>
      <p className={p}>
        Please send us an up-to-date inventory and tell us about access issues before moving day. Photos and measurements help us plan the right
        crew, equipment and truck space.
      </p>

      <h3 id="inventory" className={h3}>5. Inventory and changes to the job</h3>
      <p className={p}>
        List everything to be moved, including garage and outdoor items, an approximate box count, and the size and weight of large or unusual
        pieces. Before accepting the quote, tell us about pianos, safes, stone-topped furniture, gym equipment, and anything especially valuable
        or fragile. Some of these need a specialist or a separate quote.
      </p>
      <p className={p}>
        If you add items, change an address or tell us about a new access restriction, we will explain the effect and give you the extra price
        (or rate) and estimated time in writing. Only you or someone you nominate can approve changes. A text or platform message is enough for
        ordinary changes, and we will record your approval before doing the extra work.
      </p>
      <p className={p}>
        If there isn&apos;t enough safe or legal space for extra items, we can leave unlisted items with you or, if you agree, arrange another
        trip. You can say no to extras and keep the original job where that is safe and practical. If the original job can&apos;t go ahead, we
        will talk through the alternatives with you. If your list was accurate, you won&apos;t pay extra just because we allowed too little
        space.
      </p>

      <h3 id="access" className={h3}>6. Access and site safety</h3>
      <p className={p}>
        Tell us about stairs, lifts, steep or narrow driveways, soft or weak ground, height limits, long carries and parking restrictions at
        every address. Arrange keys, permits, lift bookings and legal parking as agreed. Please keep children and pets away from the work area,
        and point out any existing damage or delicate flooring before we start.
      </p>
      <p className={p}>
        Our crew may pause or refuse a lift, driveway, load or route that is unsafe or likely to cause damage. If that happens we will explain
        why and talk through safer options, which may include extra movers if you agree. Anyone helping on the day must follow the crew&apos;s
        safety directions. We remain responsible for taking reasonable care of the properties we work in.
      </p>

      <h3 id="packing" className={h3}>7. Packing and restricted items</h3>
      <p className={p}>Unless we are doing your packing:</p>
      <ul className={ul}>
        <li>Use sturdy boxes, seal them and label them by room. Aim for 20 kg or less per box.</li>
        <li>Empty drawers, remove loose shelves, take beds apart and bag the fittings.</li>
        <li>Empty, defrost, drain and safely disconnect appliances.</li>
        <li>Use suitable padded cartons for TVs, mirrors, artwork and glass.</li>
      </ul>
      <p className={p}>We may ask for items to be repacked, or decline to move items that are unsafe to carry as packed.</p>
      <p className={p}>
        Keep cash, jewellery, passports, medicines, important documents and anything irreplaceable with you, and back up your electronic data.
        Do not pack live animals, perishable food, illegal goods, fuel, gas cylinders, fireworks, leaking chemicals or damaged batteries. Tell us
        before booking about any other goods that could be hazardous. If we find hazardous goods, we may refuse to move them or arrange
        specialist help.
      </p>

      <h2 className={h2}>Timing, delivery and payment</h2>
      <p className={p}>
        If a settlement time, ferry sailing or building access window makes a deadline essential, tell us before booking. We will confirm in
        writing whether we can commit to it.
      </p>

      <h3 id="timing" className={h3}>8. Shared loads, backloads and delays</h3>
      <p className={p}>
        A shared load travels with other customers&apos; goods. A backload rate applies only to the route, dates and space in your quote. We may
        combine loads or transfer goods between vehicles, and we keep each customer&apos;s goods identifiable. Exclusive use of a truck needs
        written agreement. If you change the date, we will confirm any new rate before rebooking.
      </p>
      <p className={p}>
        Arrival times are estimates unless we confirm them as firm. Weather, ferry disruption, road closures, breakdowns and legally required
        driver rest can affect timing. We will keep you updated, protect your goods and take reasonable steps to reduce disruption. If a
        significant delay stops us providing the agreed service, we will discuss alternatives or refund the part not performed. This does not
        limit your other rights.
      </p>

      <h3 id="handover" className={h3}>9. Handover and waiting time</h3>
      <p className={p}>
        Please have an adult who can act for you at each address. Check rooms and outdoor areas with us before we leave. At delivery, check your
        goods off, show us where things go, and note any visible damage or missing items. Signing for delivery confirms we delivered; it does not
        mean you give up a claim. We will only leave goods unattended if you give us clear written instructions and the location is safe and
        lawful.
      </p>
      <p className={p}>
        If access, keys or your representative aren&apos;t available, we will try to contact you. Waiting time is charged only for delays you
        cause beyond the agreed allowance, at the rate we told you in advance, and we will tell you when charging starts. We never charge the
        same time twice or charge for our own delays.
      </p>

      <h3 id="storage" className={h3}>10. Storage and redelivery</h3>
      <p className={p}>
        If we can&apos;t deliver, we will first try to agree a safe alternative with you. If we can&apos;t reach you, we may put the goods into
        secure temporary storage and will promptly tell you where they are and how to collect them. We may recover reasonable, documented costs
        caused by you not providing the agreed access, subject to the law. We will agree any redelivery charge with you before sending the goods
        out again.
      </p>
      <p className={p}>
        For planned storage, we will agree in writing beforehand the location, dates, rate, billing period, access, insurance arrangements, and
        handling and release costs. We take reasonable care of goods in storage. If goods are not collected, we will follow the legal process for
        uncollected goods. Unpaid fees alone do not entitle us to dispose of your goods.
      </p>

      <h3 id="payment" className={h3}>11. Deposit and balance</h3>
      <p className={p}>
        Unless your quote or booking platform says otherwise, the deposit is 20% of the quoted total and is credited to your invoice. The balance
        is due on completion: at delivery for a move, or at the end of the work for a labour-only job. Please pay using the options on your
        invoice.
      </p>
      <p className={p}>
        A quote prepared for Work and Income (WINZ) or an employer does not mean the funding is approved. If the approved amount is less than
        the price, we will agree with you who pays the difference before the job goes ahead.
      </p>

      <h2 className={h2}>Cancellations, liability and claims</h2>
      <p className={p}>
        For changes, complaints or claims, please use the email address or booking thread shown on your quote, include your booking reference,
        and keep a copy.
      </p>

      <h3 id="you-cancel" className={h3}>12. If you cancel or reschedule</h3>
      <p className={p}>
        Tell us in writing as soon as possible. If you cancel because you changed your mind, don&apos;t turn up, or ask to move the date, we may
        charge our reasonable, unavoidable net losses caused by the change, up to the agreed booking price. These can include work already done,
        crew costs we are already committed to, ferry charges we can&apos;t get back, and proven lost profit on truck space we couldn&apos;t
        refill.
      </p>
      <p className={p}>
        We will try to rebook the space and get credits. We deduct any savings, refunds, credits and replacement income, we won&apos;t charge
        for the same loss twice, and we will give you a breakdown. We apply your deposit first, promptly refund anything left over, and invoice
        any justified shortfall. None of these charges apply where you are legally entitled to cancel without charge.
      </p>

      <h3 id="we-cancel" className={h3}>13. If we cancel, or payment is overdue</h3>
      <p className={p}>
        If we cancel before starting and it isn&apos;t your fault, you can choose a new date or a full refund. If we can&apos;t finish a job, we
        will keep your goods safe, arrange a safe handover with you and refund the services not performed. Your other legal remedies still
        apply.
      </p>
      <p className={p}>
        If you have a concern about an invoice, raise it promptly and pay the part that isn&apos;t in dispute on time. If an undisputed amount
        becomes overdue, we will give you written notice and a reasonable chance to pay before referring it for collection. We will only add
        reasonable recovery costs that we actually incur and that the law allows.
      </p>

      <h3 id="liability" className={h3}>14. Liability and insurance</h3>
      <p className={p}>
        Under limited carrier&apos;s risk, the Contract and Commercial Law Act 2017 usually limits our liability for loss or damage to $2,000 per
        unit of goods. A &quot;unit&quot; can be a packed box or container rather than each item inside it, so a box of valuables may be covered
        for no more than $2,000 in total. The Act also sets out situations where a carrier is not liable at all.
      </p>
      <p className={p}>
        Carriage at &quot;owner&apos;s risk&quot; applies only if we make a separate, valid agreement with you that meets sections 250 and 253
        of the Act. Simply accepting a quote does not put your goods at owner&apos;s risk.
      </p>
      <p className={p}>
        Our business liability insurance does not insure your belongings directly, so please check your own contents, transit and storage cover
        before we collect your goods. Pre-existing defects, inadequate packing or handling by you or your helpers affect a claim only to the
        extent they caused the loss and the law allows. We may use subcontractors, including Moving Partners, and we remain responsible to you
        for our obligations under this agreement.
      </p>

      <h3 id="claims" className={h3}>15. Claims and resolving problems</h3>
      <p className={p}>Please tell us about any problem as soon as you can. For damage or partial loss of goods we carried:</p>
      <ul className={ul}>
        <li>
          Give us written notice <strong>within 30 days</strong> after our responsibility for the goods ends (normally at delivery), subject to
          legal exceptions. Don&apos;t wait for repair quotes before giving notice.
        </li>
        <li>Say which goods are affected, the date, what happened, the extent of the loss and an estimated amount.</li>
        <li>Send photos, and keep the packaging where it is safe to do so.</li>
      </ul>
      <p className={p}>Separate time limits apply to court claims.</p>
      <p className={p}>
        We will investigate and reply in writing. If we can&apos;t resolve it together, either of us may use the{" "}
        <a className={a} href="https://www.disputestribunal.govt.nz" target="_blank" rel="noreferrer">Disputes Tribunal</a> (where eligible) or
        the courts. New Zealand law applies. Nothing in these terms limits rights that cannot lawfully be excluded, including under the Consumer
        Guarantees Act 1993 and the Fair Trading Act 1986.
      </p>

      <h3 id="privacy" className={h3}>16. Your personal information</h3>
      <p className={p}>
        We use your contact details, inventory and condition photos to plan and record your move, take payments and handle claims. We share only
        what is needed with the crew or Moving Partner doing your job, storage providers, payment providers and insurers, or where the law
        requires. Our <Link className={a} href="/privacy">privacy policy</Link> explains this in full, including how to see or correct your
        information.
      </p>

      <h2 className={h2}>Contact us</h2>
      <p className={p}>
        Sweet as Mover (Sweet as Boba Limited), {site.address}. Phone{" "}
        <a className={a} href={phoneHref(site.phone)}>{site.phone}</a> or email{" "}
        <a className={a} href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
      <p className="mt-8 text-sm text-neutral-500">Last updated 17 December 2026</p>
    </article>
  );
}

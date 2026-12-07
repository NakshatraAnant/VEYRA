"use client";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import Link from "next/link";
import { useActionState, useEffect } from "react";
import { Field, FormAlert } from "./field";
import { submitAppointment, submitBespoke, submitConcierge, submitSourcing, submitTradeApplication } from "@/app/actions/enquiries";
import type { FormState } from "@/lib/validation";
import { track } from "@/lib/analytics";

function Success({ state, title, next }: { state: FormState; title: string; next?: React.ReactNode }) {
  return (
    <div className="border border-champagne/60 bg-ivory-50 p-8 text-center md:p-12" role="status" data-testid="enquiry-success">
      <p className="eyebrow text-champagne-700">Received</p>
      <h3 className="mt-3 font-serif text-4xl">{title}</h3>
      <p className="mt-4 text-[15px] text-graphite">{state?.message}</p>
      {state?.ref && <p className="mt-6 text-[13px] uppercase tracking-[0.2em]">Your reference · <strong data-testid="enquiry-ref">{state.ref}</strong></p>}
      <p className="mt-4 text-[13px] text-graphite-500">A confirmation has been recorded for your email address. Signed-in clients can follow progress under <Link href="/account/enquiries" className="underline">My enquiries</Link>.</p>
      {next}
    </div>
  );
}

function useTrackSuccess(state: FormState, event: "enquiry_submitted" | "consultation_booked", kind: string) {
  useEffect(() => { if (state?.ok && state.ref) track(event, { kind, ref: state.ref }); }, [state, event, kind]);
}

const Honeypot = ({ name }: { name: string }) => <input type="text" name={name} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />;

export function BespokeForm({ user }: { user: { name: string; email: string; phone: string | null } | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitBespoke, null);
  const hydrated = useHydrated();
  useTrackSuccess(state, "enquiry_submitted", "bespoke");
  if (state?.ok) return <Success state={state} title="Your commission begins" />;
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-10" data-testid="bespoke-form">
      <FormAlert state={state} />
      <Honeypot name="company" />
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-serif text-2xl sm:col-span-2">The piece</legend>
        <Field as="select" name="category" label="Jewellery category" required error={fe.category} options={[["", "Select"], "Engagement ring", "Ring", "Earrings", "Necklace", "Pendant", "Bracelet", "Bangle", "Brooch", "Cufflinks", "Jewellery set", "Men's jewellery", "Other"]} />
        <Field as="select" name="metal" label="Metal preference" options={[["", "No preference"], "18K Yellow Gold", "18K White Gold", "18K Rose Gold", "Platinum", "22K Gold", "Mixed metals"]} />
        <Field name="gemstone" label="Gemstone preference" placeholder="e.g. Emerald, natural diamond, my own stone" />
        <Field name="occasion" label="Occasion" placeholder="Engagement, anniversary, gift…" />
        <Field name="budgetMin" label="Budget from (INR)" type="number" min={0} inputMode="numeric" error={fe.budgetMin} />
        <Field name="budgetMax" label="Budget up to (INR)" type="number" min={0} inputMode="numeric" error={fe.budgetMax} />
        <Field as="select" name="timeline" label="Preferred timeline" options={[["", "Flexible"], "Within 1 month", "1–2 months", "2–3 months", "3+ months"]} />
        <div>
          <label className="label" htmlFor="references">Reference images</label>
          <input id="references" name="references" type="file" accept="image/jpeg,image/png,image/webp" multiple className="block w-full text-[13px] file:mr-4 file:border-0 file:bg-onyx file:px-4 file:py-2.5 file:text-[11px] file:uppercase file:tracking-wider file:text-ivory" />
          <p className="mt-1.5 text-[12px] text-graphite-500">Up to 5 images · JPG, PNG or WebP · 8 MB each</p>
        </div>
        <Field as="textarea" name="inspiration" label="Design inspiration" required rows={5} className="sm:col-span-2" error={fe.inspiration} placeholder="Tell us about the idea, the wearer, styles you love, anything you want to avoid…" />
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className="mb-4 font-serif text-2xl sm:col-span-3">Your details</legend>
        <Field name="name" label="Name" required defaultValue={user?.name} error={fe.name} />
        <Field name="email" label="Email" type="email" required defaultValue={user?.email} error={fe.email} />
        <Field name="phone" label="Phone" type="tel" defaultValue={user?.phone ?? ""} />
      </fieldset>
      <p className="text-[12px] text-graphite-500">Submitting an enquiry does not commit you to anything. No design or manufacturing work begins until you approve a proposal and quotation. See our <Link href="/policies/privacy" className="underline">Privacy Policy</Link>.</p>
      <button className="btn-primary" disabled={pending || !hydrated} data-testid="bespoke-submit">{pending ? "Sending…" : "Submit enquiry"}</button>
    </form>
  );
}

export function SourcingForm({ user, defaults }: { user: { name: string; email: string; phone: string | null } | null; defaults?: { gemstone?: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitSourcing, null);
  const hydrated = useHydrated();
  useTrackSuccess(state, "enquiry_submitted", "sourcing");
  if (state?.ok) return <Success state={state} title="We are on the search" />;
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-10" data-testid="sourcing-form">
      <FormAlert state={state} />
      <Honeypot name="company_hp" />
      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className="mb-4 font-serif text-2xl sm:col-span-3">The gemstone</legend>
        <Field name="gemstone" label="Gemstone" required defaultValue={defaults?.gemstone} error={fe.gemstone} placeholder="e.g. Sapphire" />
        <Field name="variety" label="Variety" placeholder="e.g. Padparadscha, Paraíba-type" />
        <Field name="colour" label="Desired colour" placeholder="e.g. Royal blue" />
        <Field as="select" name="shape" label="Shape" options={[["", "Any"], "Round", "Oval", "Cushion", "Emerald cut", "Pear", "Marquise", "Princess", "Heart", "Cabochon", "Other"]} />
        <Field name="caratMin" label="Carat from" type="number" step="0.01" min={0} error={fe.caratMin} />
        <Field name="caratMax" label="Carat to" type="number" step="0.01" min={0} error={fe.caratMax} />
        <Field name="dimensions" label="Dimensions (mm)" placeholder="e.g. 8 × 6 mm" />
        <Field as="select" name="treatmentPref" label="Treatment preference" options={[["", "No preference"], "Untreated only", "Heated acceptable", "Minor enhancement acceptable", "Discuss with me"]} />
        <Field as="select" name="certificationReq" label="Certification" options={[["", "No requirement"], "Independent laboratory report required", "Report preferred", "Discuss with me"]} />
        <Field name="budgetMin" label="Budget from (INR)" type="number" min={0} />
        <Field name="budgetMax" label="Budget up to (INR)" type="number" min={0} />
        <Field name="quantity" label="Quantity" type="number" min={1} defaultValue="1" error={fe.quantity} hint="Pairs = 2, parcels as needed" />
        <Field name="intendedUse" label="Intended use" placeholder="Engagement ring, earrings, collection…" className="sm:col-span-2" />
        <Field as="select" name="timeline" label="Timeline" options={[["", "Flexible"], "Urgent (2 weeks)", "Within 1 month", "1–3 months", "3+ months"]} />
        <div className="sm:col-span-3">
          <label className="label" htmlFor="reference">Reference image</label>
          <input id="reference" name="reference" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-[13px] file:mr-4 file:border-0 file:bg-onyx file:px-4 file:py-2.5 file:text-[11px] file:uppercase file:tracking-wider file:text-ivory" />
        </div>
        <Field as="textarea" name="notes" label="Anything else" rows={4} className="sm:col-span-3" />
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className="mb-4 font-serif text-2xl sm:col-span-3">Your details</legend>
        <Field name="name" label="Name" required defaultValue={user?.name} error={fe.name} />
        <Field name="email" label="Email" type="email" required defaultValue={user?.email} error={fe.email} />
        <Field name="phone" label="Phone" type="tel" defaultValue={user?.phone ?? ""} />
      </fieldset>
      <p className="text-[12px] text-graphite-500">We will propose options with their documentation and disclosures before anything is procured. Nothing is purchased on your behalf without your written approval.</p>
      <button className="btn-primary" disabled={pending || !hydrated} data-testid="sourcing-submit">{pending ? "Sending…" : "Submit sourcing request"}</button>
    </form>
  );
}

export function ConciergeForm({ user, defaults }: { user: { name: string; email: string; phone: string | null } | null; defaults?: { type?: string; productId?: string; productName?: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitConcierge, null);
  const hydrated = useHydrated();
  useTrackSuccess(state, "enquiry_submitted", "concierge");
  if (state?.ok) return <Success state={state} title="Thank you" />;
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" data-testid="concierge-form">
      <div className="sm:col-span-2"><FormAlert state={state} /></div>
      <Honeypot name="company_hp" />
      {defaults?.productId && <input type="hidden" name="productId" value={defaults.productId} />}
      {defaults?.productName && <p className="text-[13px] text-graphite sm:col-span-2">Regarding: <strong>{defaults.productName}</strong></p>}
      <Field as="select" name="type" label="How can we help?" defaultValue={defaults?.type ?? "GENERAL"} options={[["GENERAL", "General enquiry"], ["PRODUCT", "Product enquiry"], ["SOURCING_ASSIST", "Gemstone sourcing assistance"], ["BESPOKE_ASSIST", "Bespoke assistance"], ["GIFTING", "Gifting assistance"], ["PRIVATE_CLIENT", "Private client / international"], ["SERVICE", "Care, repair or resizing"]]} />
      <Field as="select" name="channel" label="Preferred reply channel" options={[["EMAIL", "Email"], ["PHONE", "Phone call"], ["WHATSAPP", "WhatsApp"], ["WEBSITE", "Website / account"]]} />
      <Field name="name" label="Name" required defaultValue={user?.name} error={fe.name} />
      <Field name="email" label="Email" type="email" required defaultValue={user?.email} error={fe.email} />
      <Field name="phone" label="Phone / WhatsApp" type="tel" defaultValue={user?.phone ?? ""} className="sm:col-span-2" />
      <Field as="textarea" name="message" label="Message" required rows={5} className="sm:col-span-2" error={fe.message} />
      <div className="sm:col-span-2"><button className="btn-primary" disabled={pending || !hydrated} data-testid="concierge-submit">{pending ? "Sending…" : "Send to Concierge"}</button></div>
    </form>
  );
}

export function AppointmentForm({ user, purpose }: { user: { name: string; email: string; phone: string | null } | null; purpose?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitAppointment, null);
  const hydrated = useHydrated();
  useTrackSuccess(state, "consultation_booked", "appointment");
  if (state?.ok) return <Success state={state} title="Request received" />;
  const fe = state?.fieldErrors ?? {};
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" data-testid="appointment-form">
      <div className="sm:col-span-2"><FormAlert state={state} /></div>
      <Field as="select" name="mode" label="Consultation type" options={[["VIRTUAL", "Virtual (video)"], ["PHONE", "Phone"], ["IN_PERSON", "In person (by arrangement)"]]} />
      <Field name="purpose" label="Purpose" required defaultValue={purpose ?? ""} placeholder="Engagement ring, high jewellery viewing…" error={fe.purpose} />
      <Field name="preferredDate" label="Preferred date" type="date" min={tomorrow} required error={fe.preferredDate} />
      <Field as="select" name="preferredSlot" label="Preferred time (IST)" options={["10:00–12:00", "12:00–14:00", "14:00–16:00", "16:00–18:00", "18:00–19:00"]} />
      <Field name="name" label="Name" required defaultValue={user?.name} error={fe.name} />
      <Field name="email" label="Email" type="email" required defaultValue={user?.email} error={fe.email} />
      <Field name="phone" label="Phone" type="tel" defaultValue={user?.phone ?? ""} />
      <Field as="textarea" name="notes" label="Notes" rows={3} className="sm:col-span-2" />
      <p className="text-[12px] text-graphite-500 sm:col-span-2">This is a request. Your appointment is confirmed only when a member of our team contacts you.</p>
      <div className="sm:col-span-2"><button className="btn-primary" disabled={pending || !hydrated} data-testid="appointment-submit">{pending ? "Sending…" : "Request consultation"}</button></div>
    </form>
  );
}

export function TradeForm({ user }: { user: { name: string; email: string; phone: string | null } | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitTradeApplication, null);
  const hydrated = useHydrated();
  useTrackSuccess(state, "enquiry_submitted", "trade");
  if (state?.ok) return <Success state={state} title="Application received" />;
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-8" data-testid="trade-form">
      <FormAlert state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="companyName" label="Company name" required error={fe.companyName} />
        <Field as="select" name="businessType" label="Business type" required error={fe.businessType} options={[["", "Select"], "Jewellery retailer", "Jewellery designer", "Manufacturer", "Wholesaler", "Gemstone dealer", "Interior / corporate gifting", "Other"]} />
        <Field name="contactName" label="Contact name" required defaultValue={user?.name} error={fe.contactName} />
        <Field name="email" label="Business email" type="email" required defaultValue={user?.email} error={fe.email} />
        <Field name="phone" label="Phone" type="tel" required defaultValue={user?.phone ?? ""} error={fe.phone} />
        <Field as="select" name="country" label="Country" options={[["IN", "India"], ["AE", "United Arab Emirates"], ["GB", "United Kingdom"], ["US", "United States"], ["SG", "Singapore"], ["FR", "France"]]} />
        <Field name="gstin" label="GSTIN (India)" error={fe.gstin} placeholder="22AAAAA0000A1Z5" />
        <Field name="website" label="Website" type="url" placeholder="https://" />
        <Field name="yearsInBusiness" label="Years in business" type="number" min={0} />
      </div>
      <fieldset>
        <legend className="label">Interests</legend>
        <div className="flex flex-wrap gap-4 text-[14px]">
          {[["BULK_SOURCING", "Bulk gemstone sourcing"], ["MATCHED", "Matched pairs & sets"], ["MANUFACTURING", "Manufacturing"], ["WHOLESALE", "Wholesale jewellery"]].map(([v, l]) => <label key={v} className="flex items-center gap-2"><input type="checkbox" name="interests" value={v} className="accent-onyx" />{l}</label>)}
        </div>
      </fieldset>
      <Field as="textarea" name="requirements" label="Product requirements" required rows={5} error={fe.requirements} placeholder="Gemstones, quantities, specifications, frequency…" />
      <p className="text-[12px] text-graphite-500">Applications are reviewed manually. Verification may require business documents. Trade pricing is shared only with approved accounts.</p>
      <button className="btn-primary" disabled={pending || !hydrated} data-testid="trade-submit">{pending ? "Submitting…" : "Submit application"}</button>
    </form>
  );
}

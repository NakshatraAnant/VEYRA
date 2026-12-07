"use client";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useActionState } from "react";
import { addAddress, deleteAccountRequest, updateProfile } from "@/app/actions/account";
import { requestReturn, submitTradeRequirement } from "@/app/actions/enquiries";
import { requestService, submitReview } from "@/app/actions/aftercare";
import { Field, FormAlert } from "./field";
import type { FormState } from "@/lib/validation";

export function ProfileForm({ user, consent }: { user: { name: string; phone: string | null; email: string }; consent: { marketing: boolean; analytics: boolean } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, null);
  const hydrated = useHydrated();
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormAlert state={state} /></div>
      <Field name="name" label="Name" required defaultValue={user.name} />
      <Field name="phone" label="Phone" defaultValue={user.phone ?? ""} />
      <Field name="email" label="Email" defaultValue={user.email} disabled hint="Contact Concierge to change your email" className="sm:col-span-2" />
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" name="marketingConsent" defaultChecked={consent.marketing} className="accent-onyx" /> Receive occasional news from VEYRA</label>
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" name="analyticsConsent" defaultChecked={consent.analytics} className="accent-onyx" /> Allow personalised recommendations based on browsing</label>
      <div><button className="btn-primary" disabled={pending || !hydrated}>Save</button></div>
    </form>
  );
}

export function PrivacyRequest() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccountRequest, null);
  const hydrated = useHydrated();
  return <form action={action} className="space-y-3"><FormAlert state={state} />{!state?.ok && <button className="text-[13px] underline" disabled={pending || !hydrated}>Request deletion of my account and personal data</button>}</form>;
}

export function AddressForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addAddress, null);
  const hydrated = useHydrated();
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" key={state?.ok ? Date.now() : "f"}>
      <div className="sm:col-span-2"><FormAlert state={state} /></div>
      <Field name="label" label="Label" placeholder="Home, Office…" />
      <Field name="fullName" label="Full name" required error={fe.fullName} />
      <Field name="phone" label="Phone" required error={fe.phone} />
      <Field name="line1" label="Address line 1" required error={fe.line1} />
      <Field name="line2" label="Address line 2" />
      <Field name="city" label="City" required error={fe.city} />
      <Field name="state" label="State" required error={fe.state} />
      <Field name="postalCode" label="PIN code" required error={fe.postalCode} />
      <input type="hidden" name="country" value="IN" />
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="isDefault" className="accent-onyx" /> Make default</label>
      <div className="sm:col-span-2"><button className="btn-primary" disabled={pending || !hydrated}>Save address</button></div>
    </form>
  );
}

export function ReturnForm({ orderNumber }: { orderNumber: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestReturn, null);
  const hydrated = useHydrated();
  if (state?.ok) return <FormAlert state={state} />;
  return (
    <form action={action} className="space-y-4">
      <FormAlert state={state} />
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <Field as="select" name="reason" label="Reason" required options={[["", "Select a reason"], "Not as described", "Arrived damaged", "Sizing issue", "Changed my mind", "Other"]} />
      <Field as="textarea" name="details" label="Details" rows={3} />
      <div><label className="label" htmlFor="evidence">Supporting photos (optional)</label><input id="evidence" name="evidence" type="file" accept="image/jpeg,image/png,image/webp" multiple className="text-[13px]" /></div>
      <button className="btn-outline" disabled={pending || !hydrated}>Submit return request</button>
    </form>
  );
}

export function TradeRequirementForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitTradeRequirement, null);
  const hydrated = useHydrated();
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" key={state?.ok ? state.ref : "f"}>
      <div className="sm:col-span-2"><FormAlert state={state} /></div>
      <Field as="select" name="type" label="Requirement type" required options={[["BULK_SOURCING", "Bulk gemstone sourcing"], ["MATCHED_PAIRS", "Matched pairs & sets"], ["MANUFACTURING", "Manufacturing"], ["WHOLESALE", "Wholesale"]]} />
      <Field name="quantity" label="Quantity" type="number" min={1} />
      <Field as="textarea" name="details" label="Details" required rows={4} className="sm:col-span-2" />
      <div><button className="btn-primary" disabled={pending || !hydrated}>Submit requirement</button></div>
    </form>
  );
}

export function ServiceRequestForm({ items }: { items: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestService, null);
  const hydrated = useHydrated();
  const fe = state?.fieldErrors ?? {};
  if (state?.ok) return <div data-testid="service-success"><FormAlert state={state} /></div>;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" data-testid="service-form">
      <div className="sm:col-span-2"><FormAlert state={state} /></div>
      <Field as="select" name="orderItemId" label="Piece" required error={fe.orderItemId} options={items.map((i) => [i.id, i.label] as [string, string])} className="sm:col-span-2" />
      <Field as="select" name="service" label="Service" options={[["CLEANING", "Cleaning & polishing"], ["RESIZING", "Resizing"], ["REPAIR", "Repair"], ["INSPECTION", "Setting inspection"], ["VALUATION_DOCS", "Documentation / valuation support"]]} />
      <Field as="select" name="channel" label="Contact me by" options={[["EMAIL", "Email"], ["PHONE", "Phone"], ["WHATSAPP", "WhatsApp"]]} />
      <Field as="textarea" name="message" label="What do you need?" required error={fe.message} className="sm:col-span-2" />
      <div><button className="btn-primary" disabled={pending || !hydrated} data-testid="service-submit">{pending ? "Sending…" : "Request service"}</button></div>
    </form>
  );
}

export function ReviewForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitReview, null);
  const hydrated = useHydrated();
  const fe = state?.fieldErrors ?? {};
  if (state?.ok) return <div data-testid="review-success"><FormAlert state={state} /></div>;
  return (
    <form action={action} className="mt-3 grid gap-3" data-testid="review-form">
      <FormAlert state={state} />
      <input type="hidden" name="productId" value={productId} />
      <Field as="select" name="rating" label="Rating" error={fe.rating} options={[["5", "5 — Exceptional"], ["4", "4 — Very good"], ["3", "3 — Good"], ["2", "2 — Fair"], ["1", "1 — Poor"]]} />
      <Field name="title" label="Title" required error={fe.title} />
      <Field as="textarea" name="body" label="Your review" required error={fe.body} />
      <div><button className="btn-outline btn-sm" disabled={pending || !hydrated} data-testid="review-submit">{pending ? "Sending…" : "Submit review"}</button></div>
    </form>
  );
}

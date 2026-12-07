"use client";
import { useRedirectOnSuccess } from "@/lib/hooks/use-redirect";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { placeOrder } from "@/app/actions/checkout";
import { Field, FormAlert } from "./field";
import { computeTotals, type DeliveryOption, type PricingConfig } from "@/lib/pricing";
import type { FormState } from "@/lib/validation";

type Country = { code: string; name: string; checkoutEnabled: boolean; dutiesNote: string | null; taxRatePercent: number };
type Addr = { id: string; isDefault: boolean; label: string | null; fullName: string; phone: string; line1: string; line2: string | null; city: string; state: string; postalCode: string; country: string };
const fmt = (m: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(m / 100);
const STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];

export function CheckoutForm({ lines, pricing, countries, user, addresses, providerLabel, isDemo }: { lines: { unitMinor: number; quantity: number; name: string; summary: string; lineMinor: number; image: string | null }[]; pricing: PricingConfig; countries: Country[]; user: { email: string; name: string; phone: string | null } | null; addresses: Addr[]; providerLabel: string | null; isDemo: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(placeOrder, null);
  useRedirectOnSuccess(state);
  const hydrated = useHydrated();
  const [delivery, setDelivery] = useState<DeliveryOption>("STANDARD_INSURED");
  const [country, setCountry] = useState("IN");
  const [billingSame, setBillingSame] = useState(true);
  const def = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addr, setAddr] = useState<Addr | undefined>(def);
  const c = countries.find((x) => x.code === country);
  const totals = useMemo(() => computeTotals(lines, delivery, { ...pricing, taxRatePercent: c?.taxRatePercent || pricing.taxRatePercent }), [lines, delivery, pricing, c]);
  const fe = state?.fieldErrors ?? {};
  const blocked = !c?.checkoutEnabled;
  return (
    <form action={action} className="grid gap-12 lg:grid-cols-12" noValidate>
      <div className="space-y-12 lg:col-span-7">
        <FormAlert state={state} />
        <fieldset>
          <legend className="font-serif text-2xl">Contact</legend>
          {!user && <p className="mt-1 text-[13px] text-graphite-500">Checking out as a guest. <Link href="/account/login?next=/checkout" className="underline">Sign in</Link> for faster checkout.</p>}
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field name="email" label="Email" type="email" autoComplete="email" required defaultValue={user?.email} error={fe.email} />
            <Field name="phone" label="Phone" type="tel" autoComplete="tel" required defaultValue={user?.phone ?? ""} error={fe.phone} hint="For delivery coordination only" />
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-serif text-2xl">Shipping address</legend>
          {addresses.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">{addresses.map((a) => <button type="button" key={a.id} onClick={() => setAddr(a)} className={`chip ${addr?.id === a.id ? "border-onyx bg-onyx text-ivory" : "border-ivory-300"}`}>{a.label || a.city}</button>)}</div>
          )}
          <div className="mt-5 grid gap-5 sm:grid-cols-2" key={addr?.id ?? "new"}>
            <Field name="shipping.fullName" label="Full name" required autoComplete="name" defaultValue={addr?.fullName ?? user?.name} error={fe["shipping.fullName"] ?? fe.name} />
            <Field name="shipping.phone" label="Recipient phone" type="tel" required defaultValue={addr?.phone ?? user?.phone ?? ""} error={fe["shipping.phone"]} />
            <Field name="shipping.line1" label="Address line 1" required autoComplete="address-line1" defaultValue={addr?.line1} error={fe["shipping.line1"]} className="sm:col-span-2" />
            <Field name="shipping.line2" label="Address line 2" autoComplete="address-line2" defaultValue={addr?.line2 ?? ""} className="sm:col-span-2" />
            <Field name="shipping.city" label="City" required autoComplete="address-level2" defaultValue={addr?.city} error={fe["shipping.city"]} />
            {country === "IN" ? <Field as="select" name="shipping.state" label="State / UT" required defaultValue={addr?.state ?? ""} options={[["", "Select"], ...STATES.map((s) => [s, s] as [string, string])]} error={fe["shipping.state"]} />
              : <Field name="shipping.state" label="State / Region" required error={fe["shipping.state"]} />}
            <Field name="shipping.postalCode" label={country === "IN" ? "PIN code" : "Postal code"} required autoComplete="postal-code" inputMode={country === "IN" ? "numeric" : undefined} defaultValue={addr?.postalCode} error={fe["shipping.postalCode"]} />
            <div>
              <label className="label" htmlFor="country">Country *</label>
              <select id="country" name="shipping.country" className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
                {countries.map((x) => <option key={x.code} value={x.code}>{x.name}{x.checkoutEnabled ? "" : " — via Concierge"}</option>)}
              </select>
            </div>
          </div>
          {blocked && <p role="alert" className="mt-4 border border-champagne/60 bg-champagne-200/30 p-4 text-[13px]">Online checkout is currently available for delivery within India only. {c?.dutiesNote} Please <Link href="/concierge?type=PRIVATE_CLIENT" className="underline">contact VEYRA Concierge</Link> for an international quotation.</p>}
          {user && <label className="mt-4 flex items-center gap-2 text-[13px]"><input type="checkbox" name="saveAddress" className="accent-onyx" /> Save this address to my account</label>}
        </fieldset>
        <fieldset>
          <legend className="font-serif text-2xl">Billing</legend>
          <label className="mt-4 flex items-center gap-2 text-[14px]"><input type="checkbox" name="billingSame" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} className="accent-onyx" /> Same as shipping address</label>
          {!billingSame && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field name="billing.fullName" label="Full name" required error={fe["billing.fullName"]} />
              <Field name="billing.phone" label="Phone" type="tel" required error={fe["billing.phone"]} />
              <Field name="billing.line1" label="Address line 1" required className="sm:col-span-2" error={fe["billing.line1"]} />
              <Field name="billing.line2" label="Address line 2" className="sm:col-span-2" />
              <Field name="billing.city" label="City" required error={fe["billing.city"]} />
              <Field name="billing.state" label="State" required error={fe["billing.state"]} />
              <Field name="billing.postalCode" label="Postal code" required error={fe["billing.postalCode"]} />
              <input type="hidden" name="billing.country" value="IN" />
            </div>
          )}
        </fieldset>
        <fieldset>
          <legend className="font-serif text-2xl">Delivery</legend>
          <div className="mt-4 space-y-3">
            {([["STANDARD_INSURED", "Standard insured delivery", totals.subtotal >= pricing.freeShippingThresholdMinor ? "Complimentary" : fmt(pricing.standardShippingMinor)], ["EXPRESS_INSURED", "Express insured delivery", fmt(pricing.expressShippingMinor)]] as [DeliveryOption, string, string][]).map(([v, l, p]) => (
              <label key={v} className={`flex cursor-pointer items-center justify-between border p-4 text-[14px] ${delivery === v ? "border-onyx" : "border-ivory-300"}`}>
                <span className="flex items-center gap-3"><input type="radio" name="delivery" value={v} checked={delivery === v} onChange={() => setDelivery(v)} className="accent-onyx" />{l}</span><span>{p}</span>
              </label>
            ))}
          </div>
          <Field as="textarea" name="notes" label="Order notes (optional)" className="mt-5" rows={3} placeholder="Gift message, delivery instructions…" />
        </fieldset>
        <fieldset>
          <legend className="font-serif text-2xl">Payment</legend>
          {providerLabel ? (
            <div className="mt-4 border border-ivory-300 p-4 text-[14px]">
              <p className="font-medium">{providerLabel}</p>
              {isDemo && <p className="mt-2 border-l-2 border-champagne bg-champagne-200/30 px-3 py-2 text-[12.5px]" data-testid="demo-payment-notice"><strong>Demonstration mode.</strong> This local build is not connected to a payment provider. No real payment will be requested or taken, and the order will be marked as a demonstration order.</p>}
            </div>
          ) : <p className="mt-4 text-[14px] text-danger">Online payment is not configured. Please contact Concierge to complete your purchase.</p>}
          <label className="mt-5 flex items-start gap-3 text-[13px]"><input type="checkbox" name="acceptTerms" required className="mt-0.5 accent-onyx" /><span>I agree to the <Link href="/policies/terms" className="underline" target="_blank">Terms</Link>, <Link href="/policies/returns-refunds" className="underline" target="_blank">Return Policy</Link> and <Link href="/policies/privacy" className="underline" target="_blank">Privacy Policy</Link>.</span></label>
          {fe.acceptTerms && <p className="mt-1 text-[12px] text-danger">{fe.acceptTerms}</p>}
        </fieldset>
      </div>
      <aside className="lg:col-span-5">
        <div className="sticky top-32 border border-ivory-200 bg-white p-6">
          <h2 className="font-serif text-2xl">Order summary</h2>
          <ul className="mt-5 space-y-4">{lines.map((l, i) => <li key={i} className="flex gap-3 text-[13px]"><div className="h-16 w-13 shrink-0 bg-onyx">{l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}</div><div className="flex-1"><p className="font-medium">{l.name} × {l.quantity}</p>{l.summary && <p className="text-graphite-500">{l.summary}</p>}</div><p>{fmt(l.lineMinor)}</p></li>)}</ul>
          <dl className="mt-6 space-y-2.5 border-t border-ivory-200 pt-4 text-[14px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{fmt(totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{totals.shipping ? fmt(totals.shipping) : "Complimentary"}</dd></div>
            <div className="flex justify-between text-graphite-500"><dt>{pricing.taxLabel}</dt><dd>{fmt(totals.tax)}</dd></div>
            <div className="flex justify-between border-t border-ivory-200 pt-3 text-[17px] font-semibold"><dt>Total</dt><dd data-testid="checkout-total">{fmt(totals.total)}</dd></div>
          </dl>
          <button type="submit" disabled={pending || blocked || !providerLabel || !hydrated} className="btn-primary mt-6 w-full" data-testid="place-order">{pending ? "Placing order…" : isDemo ? "Place demonstration order" : "Continue to payment"}</button>
          <p className="mt-3 text-[11.5px] leading-relaxed text-graphite-500">Ready-stock items are reserved for 30 minutes while you complete payment. Your order is confirmed only after payment is verified.</p>
        </div>
      </aside>
    </form>
  );
}

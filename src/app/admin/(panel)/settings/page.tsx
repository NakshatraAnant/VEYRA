import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { integrationStatus } from "@/lib/env";
import { saveCountry, saveCurrency, saveSettings } from "@/app/actions/admin/content";
import { AdminHeader, Section } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";

export const metadata = { title: "Settings" };

export default async function SettingsAdmin() {
  await requireStaff("settings.edit");
  const [pricing, contact, announcement, footerNote, currencies, countries] = await Promise.all([getSetting("pricing"), getSetting("contact"), getSetting("announcement"), getSetting("footerNote"), prisma.currency.findMany({ orderBy: { code: "asc" } }), prisma.country.findMany({ orderBy: { name: "asc" } })]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Pricing, tax & shipping (India)">
          <ActionForm action={saveSettings.bind(null, "pricing")} submit="Save pricing" className="grid gap-3 sm:grid-cols-2 sm:space-y-0">
            <F label="Tax label" name="taxLabel" defaultValue={pricing.taxLabel} /><F label="Tax rate %" name="taxRatePercent" type="number" step="0.01" defaultValue={pricing.taxRatePercent} hint="Confirm applicable GST with your accountant" />
            <F label="Free shipping above (₹)" name="freeShippingThreshold" type="number" defaultValue={pricing.freeShippingThresholdMinor / 100} /><F label="Standard insured (₹)" name="standardShipping" type="number" defaultValue={pricing.standardShippingMinor / 100} />
            <F label="Express insured (₹)" name="expressShipping" type="number" defaultValue={pricing.expressShippingMinor / 100} />
            <div className="space-y-2 pt-5"><Check label="Prices include tax" name="pricesIncludeTax" defaultChecked={pricing.pricesIncludeTax} /><Check label="Store collection available" name="storeCollectionEnabled" defaultChecked={pricing.storeCollectionEnabled} /></div>
          </ActionForm>
        </Section>
        <Section title="Contact & grievance">
          <ActionForm action={saveSettings.bind(null, "contact")} submit="Save contact" className="grid gap-3 sm:grid-cols-2 sm:space-y-0">
            <F label="Email" name="email" defaultValue={contact.email} /><F label="Phone" name="phone" defaultValue={contact.phone} /><F label="WhatsApp (intl format)" name="whatsapp" defaultValue={contact.whatsapp} /><F label="Hours" name="hours" defaultValue={contact.hours} />
            <F label="Address" name="address" as="textarea" rows={2} defaultValue={contact.address} className="sm:col-span-2" /><F label="Grievance officer" name="grievanceOfficer" defaultValue={contact.grievanceOfficer} className="sm:col-span-2" />
          </ActionForm>
        </Section>
        <Section title="Announcement bar">
          <ActionForm action={saveSettings.bind(null, "announcement")} submit="Save"><F label="Text" name="text" defaultValue={announcement.text} /><Check label="Show announcement" name="enabled" defaultChecked={announcement.enabled} /></ActionForm>
        </Section>
        <Section title="Footer note"><ActionForm action={saveSettings.bind(null, "footerNote")} submit="Save"><F label="Text" name="text" defaultValue={footerNote} /></ActionForm></Section>
      </div>
      <Section title="Display currencies">
        <p className="mb-3 text-[12px] text-graphite-500">Indicative conversion for display only. Checkout charges in INR. Update rates manually or connect an FX provider.</p>
        <div className="grid gap-3 md:grid-cols-3">{currencies.map((c) => <ActionForm key={c.code} action={saveCurrency.bind(null, c.code)} submit={`Save ${c.code}`} className="border border-ivory-200 p-3"><F label={`${c.code} (${c.symbol}) per ₹1`} name="rateFromINR" type="number" step="0.000001" defaultValue={String(c.rateFromINR)} /><Check label="Enabled" name="enabled" defaultChecked={c.enabled} /></ActionForm>)}</div>
      </Section>
      <Section title="Countries & checkout">
        <p className="mb-3 text-[12px] text-graphite-500">India is the default market. International checkout stays disabled until tax, duties, shipping partners and legal terms are ready.</p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{countries.map((c) => <ActionForm key={c.code} action={saveCountry.bind(null, c.code)} submit={`Save ${c.code}`} className="border border-ivory-200 p-3"><p className="font-medium">{c.name} ({c.code}) · {c.currency}</p><div className="grid grid-cols-2 gap-2"><F label="Tax label" name="taxLabel" defaultValue={c.taxLabel} /><F label="Tax %" name="taxRatePercent" type="number" step="0.01" defaultValue={String(c.taxRatePercent)} /></div><F label="Duties note" name="dutiesNote" defaultValue={c.dutiesNote} /><F label="Export documents required" name="exportDocsNote" defaultValue={c.exportDocsNote} /><Check label="Shipping enabled" name="shippingEnabled" defaultChecked={c.shippingEnabled} /><Check label="Checkout enabled" name="checkoutEnabled" defaultChecked={c.checkoutEnabled} />{c.code !== "IN" && <F label='Type "CONFIRMED" to enable checkout' name="confirmIntl" />}</ActionForm>)}</div>
      </Section>
      <Section title="Integrations (read from environment)">
        <dl className="grid grid-cols-[160px_1fr] gap-y-1.5 text-[13px]">{Object.entries(integrationStatus()).map(([k, v]) => <div key={k} className="contents"><dt className="capitalize text-graphite-500">{k.replace(/([A-Z])/g, " $1")}</dt><dd>{v}</dd></div>)}</dl>
        <p className="mt-3 text-[12px] text-graphite-500">Secrets are configured via environment variables on the server and are never displayed here.</p>
      </Section>
    </div>
  );
}

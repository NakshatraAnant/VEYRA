import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { PageHero, Steps } from "@/components/site/page-hero";
import { SourcingForm } from "@/components/forms/enquiry-forms";
import { SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Gemstone Sourcing", description: "Request a specific gemstone, matched pair, calibrated parcel or rare variety.", alternates: { canonical: "/sourcing" } };

export default async function Sourcing({ searchParams }: { searchParams: Promise<{ gemstone?: string }> }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  return (
    <>
      <PageHero eyebrow="Gemstone Sourcing" title="The stone you have in mind" image="/media/home/sourcing.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Gemstone Sourcing" }]} intro="Specific colours, exact dimensions, matched pairs, calibrated parcels or a rare variety. Describe what you need — we propose options with full disclosure before anything is procured." />
      <section className="container-luxe py-20">
        <Steps steps={[["Your brief", "Species, colour, size, treatment and certification requirements."], ["Options", "We review candidates and propose suitable stones with documentation."], ["Quotation", "Transparent pricing and timelines. You decide."], ["Procurement & delivery", "Only after your approval — tracked through to delivery."]]} />
      </section>
      <section className="bg-ivory-100">
        <div className="container-luxe grid gap-14 py-20 lg:grid-cols-12">
          <div className="lg:col-span-4"><SectionHeading eyebrow="Request" title="Describe your gemstone" intro="Trade clients with an approved account are recognised automatically when signed in." /></div>
          <div className="lg:col-span-8"><SourcingForm user={user ? { name: user.name, email: user.email, phone: user.phone } : null} defaults={{ gemstone: sp.gemstone?.slice(0, 80) }} /></div>
        </div>
      </section>
    </>
  );
}

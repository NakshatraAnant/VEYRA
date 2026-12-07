import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { PageHero, Steps } from "@/components/site/page-hero";
import { BespokeForm } from "@/components/forms/enquiry-forms";
import { SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Bespoke Atelier", description: "Commission a bespoke VEYRA piece — from first conversation to finished jewel, with your approval at every stage.", alternates: { canonical: "/bespoke" } };

export default async function Bespoke() {
  const user = await getCurrentUser();
  return (
    <>
      <PageHero eyebrow="Bespoke Atelier" title="Designed with you. Made for you." image="/media/home/atelier.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Bespoke Atelier" }]} intro="Share an idea, a stone you own, or simply an occasion. Our atelier guides the design, sources the gemstones and crafts the piece — with nothing made until you approve it." />
      <section className="container-luxe py-20">
        <SectionHeading eyebrow="The process" title="How a commission unfolds" />
        <Steps steps={[["Consultation", "We learn about the wearer, the occasion, your budget and your timeline."], ["Design proposal", "Sketches or renders, stone options and a written quotation for your review."], ["Your approval", "Manufacturing begins only once your approval is recorded."], ["Crafting & delivery", "The piece is made, inspected against the agreed specification, and delivered insured."]]} />
      </section>
      <section className="bg-ivory-100">
        <div className="container-luxe grid gap-14 py-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Begin" title="Tell us about your idea" intro="The more you share, the better our first proposal. You'll receive an enquiry reference immediately." />
          </div>
          <div className="lg:col-span-8"><BespokeForm user={user ? { name: user.name, email: user.email, phone: user.phone } : null} /></div>
        </div>
      </section>
    </>
  );
}

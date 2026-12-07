import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/page-hero";
import { Eyebrow } from "@/components/ui/primitives";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = { title: "About VEYRA", description: BRAND.philosophy, alternates: { canonical: "/about" } };

export default function About() {
  return (
    <>
      <PageHero eyebrow="About VEYRA" title={BRAND.descriptor} crumbs={[{ label: "Home", href: "/" }, { label: "About" }]} intro={BRAND.philosophy} image="/media/home/high-jewellery.svg" />
      <section className="container-luxe grid gap-14 py-20 md:grid-cols-2">
        <div><Eyebrow>Our philosophy</Eyebrow><h2 className="display mt-4 text-5xl">The gemstone comes first.</h2></div>
        <div className="prose-luxe">
          <p>VEYRA is a design-led gemstone and fine jewellery house. We begin with the stone — its colour, its character, its story — and design around it, rather than fitting stones into a template.</p>
          <p>We offer curated ready-to-wear pieces, made-to-order designs, fully bespoke commissions, and gemstone sourcing for private clients and the trade. Our home market is India; our outlook is international.</p>
          <p>We believe trust is built on clarity. That is why every listing states whether a diamond is natural or laboratory-grown, discloses known treatments and the basis for them, and separates our own internal checks from independent laboratory certification.</p>
        </div>
      </section>
      <section className="bg-onyx text-ivory">
        <div className="container-luxe grid gap-10 py-20 md:grid-cols-3">
          {[["Refined", "Restraint in design, precision in execution."], ["Knowledgeable", "Education over persuasion — we explain, then you choose."], ["Trustworthy", "Disclosure first, always, with evidence."]].map(([t, d]) => <div key={t}><p className="font-serif text-4xl text-champagne">{t}</p><p className="mt-3 text-[15px] text-ivory/70">{d}</p></div>)}
        </div>
      </section>
      <section className="container-luxe flex flex-wrap gap-3 py-16"><Link href="/craftsmanship" className="btn-outline">Our craftsmanship</Link><Link href="/standards" className="btn-outline">Our standards</Link><Link href="/concierge" className="btn-primary">Speak to Concierge</Link></section>
    </>
  );
}

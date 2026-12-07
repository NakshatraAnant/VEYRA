import type { Metadata } from "next";
import { PageHero, Steps } from "@/components/site/page-hero";
import { Eyebrow } from "@/components/ui/primitives";
import { EarthNarrative } from "@/components/story/earth-narrative";

export const metadata: Metadata = { title: "Our Craftsmanship", description: "From gemstone selection to final inspection — how VEYRA pieces are made.", alternates: { canonical: "/craftsmanship" } };

export default function Craft() {
  return (
    <>
      <PageHero eyebrow="Our Craftsmanship" title="From Earth to Extraordinary" image="/media/categories/brooches.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Craftsmanship" }]} intro="Every piece passes through a defined sequence of steps, each with a clear owner and a recorded outcome." />
      <EarthNarrative />
      <section className="container-luxe py-20">
        <Steps steps={[["Stone selection", "Each gemstone is reviewed for colour, proportions and suitability for its intended setting."], ["Design & engineering", "Settings are designed to protect the stone and suit how the piece will be worn."], ["Making", "Casting, setting, polishing and finishing by our manufacturing partners to the agreed specification."], ["Final inspection", "Measured and inspected against the specification before dispatch, with outcomes recorded."]]} />
      </section>
      <section className="bg-ivory-100"><div className="container-luxe max-w-3xl py-20 prose-luxe"><Eyebrow>Transparency</Eyebrow><h2>What we will — and won&apos;t — claim</h2><p>We describe processes we actually follow. Manufacturing partners and workshop details are confirmed during the launch phase and will be published here once verified. We do not claim hand-made, ethical-sourcing or origin credentials for any piece unless we hold supporting evidence for that piece.</p></div></section>
    </>
  );
}

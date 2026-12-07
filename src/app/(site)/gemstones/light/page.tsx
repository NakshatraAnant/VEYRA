import type { Metadata } from "next";
import { GEM_SCIENCE } from "@/lib/gem-science";
import { LightStudio } from "@/components/universe/light-studio";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Science of Light", description: "An interactive ray tracer showing refraction, total internal reflection and dispersion in gemstones.", alternates: { canonical: "/gemstones/light" } };

export default function LightPage() {
  return (
    <>
      <PageHero eyebrow="Science of Light" title="Why gemstones sparkle" intro="Light bends as it enters a gemstone, reflects inside it when it meets a facet beyond the critical angle, and splits into colours because each wavelength bends slightly differently. Every ray here is calculated with Snell's law from the gem's refractive index." crumbs={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: "Science of Light" }]} />
      <section className="container-luxe py-16"><LightStudio gems={GEM_SCIENCE} /></section>
      <section className="container-luxe grid gap-10 pb-20 md:grid-cols-3">
        {[["Refraction", "Light slows inside a denser medium and changes direction. The refractive index (RI) measures how much: about 2.42 in diamond, 1.77 in sapphire, 1.54 in quartz."], ["Total internal reflection", "Inside the stone, light meeting a facet at more than the critical angle cannot escape and is reflected. A higher RI means a smaller critical angle — about 24.4° for diamond."], ["Dispersion", "Violet light bends more than red. A stone's dispersion — 0.044 for diamond — is how strongly it fans white light into spectral flashes, often called fire."]].map(([t, d]) => (
          <div key={t} className="border-t border-stone pt-5"><h2 className="font-serif text-2xl">{t}</h2><p className="mt-2 text-[14px] leading-relaxed text-graphite-500">{d}</p></div>
        ))}
      </section>
    </>
  );
}

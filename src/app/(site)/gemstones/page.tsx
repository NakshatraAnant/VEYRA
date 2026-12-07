import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { listProducts } from "@/lib/catalog";
import { wishlistProductIds } from "@/lib/cart";
import { ProductGrid } from "@/components/product/product-card";
import { Breadcrumbs, Eyebrow, SectionHeading } from "@/components/ui/primitives";
import { LOOSE_GEM_COLLECTIONS } from "@/lib/site";

export const metadata: Metadata = { title: "Gemstones", description: "Explore emerald, ruby, sapphire and more — gemstone education, loose stones, matched pairs and calibrated parcels.", alternates: { canonical: "/gemstones" } };

export default async function Gemstones() {
  const [guides, loose, wishlist] = await Promise.all([prisma.gemstoneGuide.findMany({ orderBy: { sortOrder: "asc" } }), listProducts({ type: "LOOSE_GEMSTONE" }, { sort: "" }), wishlistProductIds()]);
  return (
    <>
      <section className="relative overflow-hidden bg-onyx text-ivory">
        <img src="/media/categories/loose-gemstones.svg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-onyx via-onyx/70 to-transparent" />
        <div className="container-luxe relative py-20 md:py-28">
          <div className="[&_a]:text-ivory/60 [&_span]:text-ivory/60 [&_[aria-current]]:text-ivory"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gemstones" }]} /></div>
          <Eyebrow light className="mt-10">The Gemstone House</Eyebrow>
          <h1 className="display mt-4 max-w-3xl text-5xl md:text-7xl">Gemstones</h1>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/75">Learn what makes each gemstone distinctive, how it is commonly treated and how to care for it — then explore individual stones, matched pairs and calibrated parcels.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/gemstones/explorer" className="btn-gold">Gemstone Explorer</Link><Link href="/sourcing" className="btn-outline-light">Request a gemstone</Link></div>
        </div>
      </section>
      <section className="container-luxe py-20">
        <SectionHeading eyebrow="By gemstone" title="Fourteen families of colour" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {guides.map((g) => (
            <Link key={g.slug} href={`/gemstones/${g.slug}`} className="group relative aspect-square overflow-hidden bg-onyx">
              <img src={`/media/gems/${g.slug}.svg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-onyx/70 to-transparent" />
              <div className="absolute bottom-0 p-4 text-ivory"><p className="font-serif text-2xl">{g.name}</p><p className="text-[11px] uppercase tracking-[0.18em] text-ivory/70">{g.species}{g.birthMonth ? ` · ${g.birthMonth}` : ""}</p></div>
            </Link>
          ))}
          <Link href="/gemstones/other-varieties" className="group relative grid aspect-square place-items-center border border-ivory-300 bg-ivory-100 p-4 text-center hover:border-onyx"><div><p className="font-serif text-2xl">Other varieties</p><p className="mt-1 text-[12px] text-graphite-500">Alexandrite, kunzite and rare stones</p></div></Link>
        </div>
      </section>
      <section className="bg-ivory-100">
        <div className="container-luxe py-16">
          <SectionHeading eyebrow="Loose stones" title="For commissions & collectors" action={{ label: "All loose gemstones", href: "/gemstones/loose" }} />
          <div className="mb-10 flex flex-wrap gap-2">{LOOSE_GEM_COLLECTIONS.map((l) => <Link key={l.href} href={l.href} className="chip border-ivory-300 bg-ivory-50 px-4 py-2 text-[12px] hover:border-onyx">{l.label}</Link>)}</div>
          <ProductGrid items={loose.items.slice(0, 8)} wishlist={wishlist} />
        </div>
      </section>
    </>
  );
}

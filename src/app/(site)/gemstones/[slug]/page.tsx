import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";
import { Eyebrow } from "@/components/ui/primitives";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Filters> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const g = await prisma.gemstoneGuide.findUnique({ where: { slug } });
  return g ? { title: `${g.name} — Gemstone Guide & Jewellery`, description: g.intro.slice(0, 155), alternates: { canonical: `/gemstones/${g.slug}` } } : {};
}

export default async function GemPage({ params, searchParams }: P) {
  const { slug } = await params;
  const sp = await searchParams;
  const g = await prisma.gemstoneGuide.findUnique({ where: { slug } });
  if (!g) notFound();
  const related = await prisma.gemstoneGuide.findMany({ where: { OR: [{ colourFamily: g.colourFamily }, { species: g.species }], NOT: { slug: g.slug } }, take: 4 });
  const fallback = related.length ? related : await prisma.gemstoneGuide.findMany({ where: { NOT: { slug: g.slug } }, take: 4, orderBy: { sortOrder: "asc" } });
  const sections: [string, string][] = [["Characteristics", g.characteristics], ["Varieties", g.varieties], ["Common treatments", g.treatments], ["Jewellery applications", g.applications], ["Care guidance", g.care], ["Buying considerations", g.buying]];
  return (
    <CatalogView
      scope={{ variety: g.name }} searchParams={sp} basePath={`/gemstones/${g.slug}`} eyebrow={`${g.species}${g.birthMonth ? ` · Birthstone for ${g.birthMonth}` : ""}`} title={g.name} description={g.intro}
      heroImage={`/media/gems/${g.slug}.svg`} crumbs={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: g.name }]}
      facets={["category", "colour", "shape", "treatment", "metal", "grouping"]}
      intro={
        <section className="container-luxe py-16">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="sticky top-32 space-y-4 border border-ivory-200 bg-white p-6">
                <Eyebrow>At a glance</Eyebrow>
                <dl className="grid grid-cols-2 gap-y-3 text-[14px]">
                  <dt className="text-graphite-500">Species</dt><dd>{g.species}</dd>
                  <dt className="text-graphite-500">Colour family</dt><dd className="flex items-center gap-2"><span className="h-3 w-3 rotate-45" style={{ background: g.colourHex }} />{g.colourFamily}</dd>
                  {g.mohs && <><dt className="text-graphite-500">Mohs hardness</dt><dd>{g.mohs}</dd></>}
                  {g.birthMonth && <><dt className="text-graphite-500">Birthstone</dt><dd>{g.birthMonth}</dd></>}
                </dl>
                <p className="border-t border-ivory-200 pt-4 text-[12px] leading-relaxed text-graphite-500">General educational information only. Characteristics of a specific stone are confirmed only by its own documentation.</p>
                <Link href={`/sourcing?gemstone=${encodeURIComponent(g.name)}`} className="btn-primary w-full">Source a {g.name.toLowerCase()}</Link>
              </div>
            </div>
            <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-8">
              {sections.map(([t, body]) => <div key={t}><h2 className="font-serif text-2xl">{t}</h2><p className="mt-3 text-[15px] leading-relaxed text-graphite">{body}</p></div>)}
            </div>
          </div>
          <div className="mt-16 border-t border-ivory-200 pt-10"><h2 className="font-serif text-3xl">Available {g.name.toLowerCase()} pieces</h2></div>
        </section>
      }
      related={fallback.map((r) => ({ label: r.name, href: `/gemstones/${r.slug}` }))}
    />
  );
}

import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { GemExplorer, type ExplorerGem } from "@/components/product/gem-explorer";
import { Breadcrumbs, Eyebrow } from "@/components/ui/primitives";
import { toMinor } from "@/lib/money";

export const metadata: Metadata = { title: "Gemstone Explorer", description: "Explore gemstones by colour, birthstone, occasion, treatment, shape, application and price.", alternates: { canonical: "/gemstones/explorer" } };

function treatmentKind(t: string) {
  const s = t.toLowerCase();
  if (s.includes("filling of surface") || s.includes("oil")) return "Commonly filled/oiled";
  if (s.startsWith("most") || s.includes("usually untreated") || s.includes("frequently untreated")) return "Usually untreated";
  if (s.includes("heating is") || s.includes("heating to") || s.includes("standard practice")) return "Commonly heated";
  return "Varies";
}
const APPS: Record<string, string> = { rings: "Rings", "engagement-rings": "Rings", "wedding-bands": "Rings", earrings: "Earrings", necklaces: "Necklaces", pendants: "Pendants", bracelets: "Bracelets", bangles: "Bracelets", "tennis-jewellery": "Bracelets", brooches: "Brooches", cufflinks: "Cufflinks", "jewellery-sets": "Sets", "loose-gemstones": "Loose stones" };

export default async function Explorer() {
  const [guides, gems] = await Promise.all([
    prisma.gemstoneGuide.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.productGemstone.findMany({ where: { product: { status: "PUBLISHED" } }, select: { variety: true, shape: true, product: { select: { id: true, price: true, category: { select: { slug: true } } } } } }),
  ]);
  const data: ExplorerGem[] = guides.map((g) => {
    const mine = gems.filter((x) => x.variety.toLowerCase() === g.name.toLowerCase());
    const ids = new Set(mine.map((m) => m.product.id));
    const prices = mine.map((m) => toMinor(m.product.price));
    return {
      slug: g.slug, name: g.name, species: g.species, colourHex: g.colourHex, colourFamily: g.colourFamily, birthMonth: g.birthMonth, mohs: g.mohs, occasions: g.occasions, intro: g.intro,
      treatmentKind: treatmentKind(g.treatments), count: ids.size, minPriceMinor: prices.length ? Math.min(...prices) : null,
      shapes: [...new Set(mine.map((m) => (m.shape ?? "").replace(/ cabochon/i, "").split(" &")[0]).filter(Boolean))],
      applications: [...new Set(mine.map((m) => APPS[m.product.category.slug]).filter(Boolean))],
    };
  });
  return (
    <section className="container-luxe py-14 md:py-20">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: "Explorer" }]} />
      <Eyebrow className="mt-10">Interactive guide</Eyebrow>
      <h1 className="display mt-4 text-5xl md:text-7xl">Gemstone Explorer</h1>
      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-graphite-500">Narrow the gemstone families by what matters to you. Each card leads to an education page and the pieces currently available.</p>
      <div className="mt-12"><GemExplorer gems={data} /></div>
    </section>
  );
}

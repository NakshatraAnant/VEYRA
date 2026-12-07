import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters, Scope } from "@/lib/catalog";
import { DIAMOND_CATEGORIES } from "@/lib/site";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Filters> };
const COPY: Record<string, string> = {
  natural: "Natural diamonds formed deep within the earth. Every listing states natural origin explicitly; independent grading reports are shown where available.",
  "laboratory-grown": "Laboratory-grown diamonds share the physical and chemical properties of natural diamonds and are created in a controlled environment. They are always identified as laboratory-grown, including on documentation.",
  "fancy-coloured": "Diamonds with natural body colour — yellow, pink and beyond. The origin of colour should be confirmed by an independent laboratory.",
};

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const d = DIAMOND_CATEGORIES.find((x) => x.slug === slug);
  return d ? { title: d.name, description: COPY[slug], alternates: { canonical: `/diamonds/${slug}` } } : {};
}

export default async function DiamondCat({ params, searchParams }: P) {
  const { slug } = await params;
  const sp = await searchParams;
  const d = DIAMOND_CATEGORIES.find((x) => x.slug === slug);
  if (!d) notFound();
  const scope: Scope = slug === "fancy-coloured" ? { fancyColour: true } : { diamondOrigin: d.origin };
  return (
    <CatalogView
      scope={scope} searchParams={sp} basePath={`/diamonds/${slug}`} eyebrow="Diamonds" title={d.name} description={COPY[slug]}
      heroImage="/media/categories/loose-diamonds.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Diamonds", href: "/diamonds" }, { label: d.name }]} facets={["category", "shape", "metal", "style"]}
      related={DIAMOND_CATEGORIES.filter((x) => x.slug !== slug).map((x) => ({ label: x.name, href: `/diamonds/${x.slug}` })).concat([{ label: "Natural vs laboratory-grown", href: "/journal/natural-and-laboratory-grown-diamonds" }])}
    />
  );
}
export function generateStaticParams() { return DIAMOND_CATEGORIES.map((d) => ({ slug: d.slug })); }
export const dynamicParams = false;

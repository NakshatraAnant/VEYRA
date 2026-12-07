import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CatalogView } from "@/components/product/catalog-view";
import { JEWELLERY_CATEGORIES } from "@/lib/site";
import type { Filters, FacetKey } from "@/lib/catalog";

type P = { params: Promise<{ category: string }>; searchParams: Promise<Filters> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { category } = await params;
  const c = await prisma.category.findUnique({ where: { slug: category } });
  if (!c) return {};
  return { title: c.seoTitle?.replace(" | VEYRA", "") ?? c.name, description: c.seoDescription ?? c.description ?? undefined, alternates: { canonical: `/jewellery/${c.slug}` }, openGraph: { images: c.heroImage ? [c.heroImage] : [] } };
}

const RING_LIKE = ["rings", "engagement-rings", "wedding-bands"];

export default async function CategoryPage({ params, searchParams }: P) {
  const { category } = await params;
  const sp = await searchParams;
  const c = await prisma.category.findUnique({ where: { slug: category } });
  if (!c || c.kind !== "JEWELLERY") notFound();
  const facets: FacetKey[] = RING_LIKE.includes(c.slug)
    ? ["size", "metal", "metalColour", "gem", "origin", "shape", "style", "occasion"]
    : ["metal", "metalColour", "gem", "origin", "shape", "style", "occasion"];
  if (c.slug === "mens-jewellery" || c.slug === "personalised-jewellery") facets.unshift("category");
  const includeFlag = c.slug === "mens-jewellery" ? "mens" : c.slug === "personalised-jewellery" ? "personalisable" : undefined;
  const idx = JEWELLERY_CATEGORIES.findIndex((x) => x.slug === c.slug);
  const related = [...JEWELLERY_CATEGORIES.slice(idx + 1), ...JEWELLERY_CATEGORIES.slice(0, idx)].slice(0, 6).map((x) => ({ label: x.name, href: `/jewellery/${x.slug}` }));
  return (
    <CatalogView
      scope={{ categorySlug: c.slug, includeFlag }} searchParams={sp} basePath={`/jewellery/${c.slug}`} eyebrow={c.tagline ?? "Jewellery"} title={c.name} description={c.description}
      heroImage={c.heroImage} crumbs={[{ label: "Home", href: "/" }, { label: "Jewellery", href: "/jewellery" }, { label: c.name }]} facets={facets}
      related={[...related, { label: "Bespoke Atelier", href: "/bespoke" }]}
    />
  );
}

export function generateStaticParams() { return JEWELLERY_CATEGORIES.map((c) => ({ category: c.slug })); }
export const dynamicParams = false;

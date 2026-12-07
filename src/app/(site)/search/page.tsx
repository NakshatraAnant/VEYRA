import type { Metadata } from "next";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  return (
    <CatalogView
      scope={{}} searchParams={sp} basePath="/search" eyebrow="Search" title={q ? `“${q}”` : "Search the collection"}
      description={q ? "Results across jewellery, loose gemstones and diamonds." : "Use the search icon in the header to find jewellery, gemstones and diamonds."}
      crumbs={[{ label: "Home", href: "/" }, { label: "Search" }]} facets={["category", "gem", "origin", "metal", "shape"]}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { CatalogView } from "@/components/product/catalog-view";
import { JEWELLERY_CATEGORIES } from "@/lib/site";
import type { Filters } from "@/lib/catalog";

export const metadata: Metadata = { title: "Fine Jewellery", description: "Rings, earrings, necklaces, bracelets and more — fine jewellery in diamonds and coloured gemstones.", alternates: { canonical: "/jewellery" } };

export default async function JewelleryPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  return (
    <CatalogView
      scope={{ type: "JEWELLERY" }} searchParams={sp} basePath="/jewellery" eyebrow="Fine Jewellery" title="Jewellery"
      description="Every VEYRA piece begins with its gemstone. Explore rings, earrings, necklaces and more — each with clear disclosure of materials and stones."
      heroImage="/media/categories/rings.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Jewellery" }]}
      facets={["category", "metal", "metalColour", "gem", "origin", "shape", "style", "occasion"]}
      intro={
        <div className="border-b border-ivory-200 bg-ivory-100">
          <div className="container-luxe no-scrollbar flex gap-3 overflow-x-auto py-5">
            {JEWELLERY_CATEGORIES.map((c) => <Link key={c.slug} href={`/jewellery/${c.slug}`} className="chip shrink-0 border-ivory-300 bg-ivory-50 px-4 py-2 text-[12px] hover:border-onyx">{c.name}</Link>)}
          </div>
        </div>
      }
    />
  );
}

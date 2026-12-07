import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";

export const metadata: Metadata = { title: "New & Featured", description: "New arrivals and featured pieces from VEYRA.", alternates: { canonical: "/new-featured" } };

export default async function NewFeatured({ searchParams }: { searchParams: Promise<Filters & { tab?: string }> }) {
  const { tab, ...sp } = await searchParams;
  const isNew = tab === "new";
  return (
    <CatalogView
      scope={{ flags: isNew ? { newArrival: true } : { featured: true } }} searchParams={(isNew ? { ...sp, tab: "new" } : sp) as Filters} basePath="/new-featured"
      eyebrow="New & Featured" title={isNew ? "New arrivals" : "Featured pieces"} description="The current edit — new arrivals and highlights selected by the house."
      heroImage="/media/categories/necklaces.svg" crumbs={[{ label: "Home", href: "/" }, { label: "New & Featured" }]} facets={["category", "metal", "gem", "origin", "style"]}
      intro={
        <div className="container-luxe flex gap-8 pt-10">
          {[["Featured", "/new-featured", !isNew], ["New arrivals", "/new-featured?tab=new", isNew]].map(([l, h, a]) => (
            <Link key={h as string} href={h as string} className={clsx("pb-2 text-[12px] font-semibold uppercase tracking-[0.2em]", a ? "border-b-2 border-onyx" : "text-graphite-500")}>{l as string}</Link>
          ))}
        </div>
      }
    />
  );
}

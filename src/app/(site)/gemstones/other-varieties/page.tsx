import type { Metadata } from "next";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";
import { GEMSTONES, titleCase } from "@/lib/site";

export const metadata: Metadata = { title: "Rare & Other Gemstone Varieties", description: "Alexandrite, kunzite and other gemstone varieties beyond the classic fourteen.", alternates: { canonical: "/gemstones/other-varieties" } };

export default async function Other({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  return (
    <CatalogView
      scope={{ excludeVarieties: GEMSTONES.map(titleCase) }} searchParams={sp} basePath="/gemstones/other-varieties" eyebrow="Rare gemstones" title="Other varieties"
      description="Collector varieties and rarer gemstones. Where claims such as colour change or natural origin matter to value, we recommend an independent laboratory report before purchase."
      heroImage="/media/gems/tourmaline.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: "Other varieties" }]}
      facets={["gem", "colour", "shape", "treatment"]} related={[{ label: "Request a rare gemstone", href: "/sourcing" }]}
    />
  );
}

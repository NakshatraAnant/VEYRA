import type { Metadata } from "next";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";
import { LOOSE_GEM_COLLECTIONS } from "@/lib/site";

export const metadata: Metadata = { title: "Loose Gemstones", description: "Individually selected loose gemstones, matched pairs, matched sets and calibrated parcels.", alternates: { canonical: "/gemstones/loose" } };

export default async function Loose({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  const title = sp.grouping === "MATCHED_PAIR" ? "Matched pairs" : sp.grouping === "MATCHED_SET" ? "Matched sets" : sp.form === "CABOCHON" ? "Cabochons" : sp.form === "FACETED" ? "Faceted stones" : sp.calibrated === "1" ? "Calibrated gemstones" : "Loose gemstones";
  return (
    <CatalogView
      scope={{ type: "LOOSE_GEMSTONE" }} searchParams={sp} basePath="/gemstones/loose" eyebrow="Loose Gemstones" title={title}
      description="Each stone is listed with its disclosed treatment and the basis for that disclosure. Independent laboratory reports are shown where they exist."
      heroImage="/media/categories/loose-gemstones.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: title }]}
      facets={["gem", "colour", "shape", "treatment", "form", "grouping"]} ranges={[{ min: "caratMin", max: "caratMax", label: "Carat weight" }]}
      toggles={[{ key: "certified", label: "Independent laboratory report available" }, { key: "calibrated", label: "Calibrated only" }]}
      related={LOOSE_GEM_COLLECTIONS.map((l) => ({ label: l.label, href: l.href }))}
    />
  );
}

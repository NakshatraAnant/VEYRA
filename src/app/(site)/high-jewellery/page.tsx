import type { Metadata } from "next";
import Link from "next/link";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";

export const metadata: Metadata = { title: "High Jewellery", description: "One-of-one high jewellery creations from VEYRA. Private viewings by appointment.", alternates: { canonical: "/high-jewellery" } };

export default async function HighJewellery({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  return (
    <CatalogView
      scope={{ flags: { highJewellery: true } }} searchParams={sp} basePath="/high-jewellery" eyebrow="High Jewellery" title="Singular creations"
      description="Pieces conceived around exceptional stones, made once. Every high jewellery acquisition is accompanied by a private consultation."
      heroImage="/media/home/high-jewellery.svg" crumbs={[{ label: "Home", href: "/" }, { label: "High Jewellery" }]} facets={["category", "gem", "metal"]}
      intro={<div className="bg-emerald-900 text-ivory"><div className="container-luxe flex flex-col items-start justify-between gap-4 py-8 md:flex-row md:items-center"><p className="font-serif text-2xl">Private client services — viewings, provenance discussions and documentation review.</p><Link href="/concierge/appointment?purpose=High%20jewellery%20viewing" className="btn-gold">Request a private viewing</Link></div></div>}
    />
  );
}

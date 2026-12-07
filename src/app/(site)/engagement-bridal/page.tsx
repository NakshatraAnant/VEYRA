import type { Metadata } from "next";
import Link from "next/link";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";

export const metadata: Metadata = { title: "Engagement & Bridal", description: "Engagement rings, wedding bands and bridal jewellery in natural and laboratory-grown diamonds and coloured gemstones.", alternates: { canonical: "/engagement-bridal" } };

export default async function Bridal({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  return (
    <CatalogView
      scope={{ flags: { bridal: true } }} searchParams={sp} basePath="/engagement-bridal" eyebrow="Engagement & Bridal" title="A promise, precisely made"
      description="Configure a solitaire, choose a coloured-stone trilogy, or commission something entirely your own. Natural and laboratory-grown diamonds are always clearly identified."
      heroImage="/media/categories/engagement-rings.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Engagement & Bridal" }]} facets={["category", "size", "metal", "origin", "shape", "gem", "style"]}
      related={[{ label: "Engagement Rings", href: "/jewellery/engagement-rings" }, { label: "Wedding Bands", href: "/jewellery/wedding-bands" }, { label: "Jewellery Sets", href: "/jewellery/jewellery-sets" }, { label: "Choosing an engagement ring", href: "/journal/choosing-an-engagement-ring" }]}
      intro={
        <div className="bg-ivory-100">
          <div className="container-luxe grid gap-6 py-10 md:grid-cols-3">
            {[["Configure your solitaire", "Metal, diamond origin, shape, setting and size — priced as you go.", "/product/solene-solitaire-engagement-ring-0001"], ["Natural or laboratory-grown", "Understand the difference before you choose.", "/journal/natural-and-laboratory-grown-diamonds"], ["Bespoke bridal", "Design a ring or parure entirely around you.", "/bespoke"]].map(([t, d, h]) => (
              <Link key={t} href={h} className="group border border-ivory-300 bg-ivory-50 p-6 hover:border-onyx"><h3 className="font-serif text-2xl group-hover:text-champagne-700">{t}</h3><p className="mt-2 text-[14px] text-graphite-500">{d}</p></Link>
            ))}
          </div>
        </div>
      }
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { CatalogView } from "@/components/product/catalog-view";
import type { Filters } from "@/lib/catalog";
import { DIAMOND_CATEGORIES } from "@/lib/site";

export const metadata: Metadata = { title: "Diamonds", description: "Natural, laboratory-grown and fancy-coloured diamonds — always clearly distinguished.", alternates: { canonical: "/diamonds" } };

export default async function Diamonds({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  return (
    <CatalogView
      scope={{ hasDiamond: true }} searchParams={sp} basePath="/diamonds" eyebrow="Diamonds" title="Diamonds, clearly described"
      description="Natural and laboratory-grown diamonds are both real diamonds — but they differ in origin, documentation and value. We never confuse the two."
      heroImage="/media/categories/loose-diamonds.svg" crumbs={[{ label: "Home", href: "/" }, { label: "Diamonds" }]} facets={["origin", "category", "shape", "metal"]}
      toggles={[{ key: "certified", label: "Independent grading report available" }]}
      intro={
        <div className="container-luxe grid gap-5 py-12 md:grid-cols-3">
          {DIAMOND_CATEGORIES.map((d) => (
            <Link key={d.slug} href={`/diamonds/${d.slug}`} className="group border border-ivory-300 bg-white p-7 hover:border-onyx">
              <p className="eyebrow text-champagne-700">{d.slug === "natural" ? "Formed in the earth" : d.slug === "laboratory-grown" ? "Created in a laboratory" : "Natural colour"}</p>
              <h2 className="mt-3 font-serif text-3xl group-hover:text-champagne-700">{d.name}</h2>
              <p className="mt-2 text-[14px] text-graphite-500">{d.slug === "natural" ? "Natural diamonds, identified as such on every listing." : d.slug === "laboratory-grown" ? "Real diamonds grown by CVD or HPHT — always disclosed." : "Yellow, pink and other naturally coloured diamonds where available."}</p>
            </Link>
          ))}
        </div>
      }
    />
  );
}

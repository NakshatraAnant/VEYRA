import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { EmptyState } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Virtual exhibitions", alternates: { canonical: "/exhibitions" } };
export const dynamic = "force-dynamic";

export default async function Exhibitions() {
  const list = await prisma.exhibition.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { items: true } } } });
  return (
    <>
      <PageHero eyebrow="The Virtual Gallery" title="Exhibitions" intro="Curated rooms of pieces and stories." crumbs={[{ label: "Home", href: "/" }, { label: "Exhibitions" }]} />
      <section className="container-luxe py-16">
        {list.length ? <div className="grid gap-4 md:grid-cols-2">{list.map((e) => (
          <Link key={e.id} href={`/exhibitions/${e.slug}`} className="world-universe block p-10">
            {e.isDemo && <span className="text-[10px] uppercase tracking-[0.2em] text-champagne">Demonstration</span>}
            <h2 className="mt-3 font-serif text-4xl">{e.title}</h2>
            <p className="mt-2 text-porcelain/70">{e.intro}</p>
            <p className="mt-6 text-[12px] uppercase tracking-[0.16em] text-porcelain/50">{e._count.items} works</p>
          </Link>
        ))}</div> : <EmptyState title="No exhibitions are open" body="New exhibitions will be announced in the Journal." />}
      </section>
    </>
  );
}

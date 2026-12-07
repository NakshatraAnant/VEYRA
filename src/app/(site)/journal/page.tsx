import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { EmptyState } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "VEYRA Journal", description: "Gemstone and diamond education, buying guides, craftsmanship and care.", alternates: { canonical: "/journal" } };

export default async function Journal({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const [cats, articles] = await Promise.all([
    prisma.journalCategory.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { articles: { where: { status: "PUBLISHED" } } } } } }),
    prisma.journalArticle.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, ...(category ? { category: { slug: category } } : {}) }, orderBy: { publishedAt: "desc" }, include: { category: true } }),
  ]);
  const [lead, ...rest] = articles;
  return (
    <>
      <PageHero eyebrow="VEYRA Journal" title="Knowledge, shared" crumbs={[{ label: "Home", href: "/" }, { label: "Journal" }]} intro="Education first: how gemstones and diamonds differ, what treatments mean, and how to choose and care for fine jewellery." />
      <section className="container-luxe py-14">
        <div className="no-scrollbar mb-12 flex gap-2 overflow-x-auto">
          <Link href="/journal" className={clsx("chip shrink-0 px-4 py-2", !category ? "border-onyx bg-onyx text-ivory" : "border-ivory-300")}>All</Link>
          {cats.filter((c) => c._count.articles > 0).map((c) => <Link key={c.slug} href={`/journal?category=${c.slug}`} className={clsx("chip shrink-0 px-4 py-2", category === c.slug ? "border-onyx bg-onyx text-ivory" : "border-ivory-300")}>{c.name}</Link>)}
        </div>
        {!lead ? <EmptyState title="No articles yet" /> : (
          <>
            <Link href={`/journal/${lead.slug}`} className="group grid gap-8 md:grid-cols-2 md:items-center">
              <div className="aspect-[16/10] overflow-hidden bg-onyx">{lead.coverImage && <img src={lead.coverImage} alt="" className="h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105" />}</div>
              <div><p className="eyebrow text-champagne-700">{lead.category.name} · {lead.readMinutes} min read</p><h2 className="display mt-4 text-4xl md:text-5xl group-hover:text-champagne-700">{lead.title}</h2><p className="mt-4 text-[16px] text-graphite-500">{lead.excerpt}</p></div>
            </Link>
            <div className="mt-16 grid gap-x-8 gap-y-14 md:grid-cols-3">
              {rest.map((a) => (
                <Link key={a.id} href={`/journal/${a.slug}`} className="group">
                  <div className="aspect-[16/10] overflow-hidden bg-onyx">{a.coverImage && <img src={a.coverImage} alt="" loading="lazy" className="h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105" />}</div>
                  <p className="eyebrow mt-5 text-champagne-700">{a.category.name}</p>
                  <h3 className="mt-2 font-serif text-2xl leading-snug group-hover:text-champagne-700">{a.title}</h3>
                  <p className="mt-2 text-[14px] text-graphite-500">{a.excerpt}</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}

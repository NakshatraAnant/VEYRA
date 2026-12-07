import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { cardInclude, toCard } from "@/lib/catalog";
import { wishlistProductIds } from "@/lib/cart";
import { ProductGrid } from "@/components/product/product-card";
import { Breadcrumbs } from "@/components/ui/primitives";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";
import { ReadingProgress, SaveArticle } from "@/components/site/reading";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const a = await prisma.journalArticle.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!a) return {};
  return { title: a.seoTitle?.replace(" | VEYRA Journal", "") ?? a.title, description: a.seoDescription ?? a.excerpt, alternates: { canonical: `/journal/${a.slug}` }, openGraph: { type: "article", title: a.title, description: a.excerpt, images: a.coverImage ? [a.coverImage] : [], publishedTime: a.publishedAt?.toISOString() } };
}

export default async function Article({ params }: P) {
  const { slug } = await params;
  const a = await prisma.journalArticle.findFirst({ where: { slug, status: "PUBLISHED", publishedAt: { lte: new Date() } }, include: { category: true, products: { where: { status: "PUBLISHED" }, include: cardInclude } } });
  if (!a) notFound();
  const user = await getCurrentUser();
  const isSaved = user ? !!(await prisma.savedArticle.findUnique({ where: { userId_articleId: { userId: user.id, articleId: a.id } } })) : false;
  const [related, wishlist] = await Promise.all([prisma.journalArticle.findMany({ where: { status: "PUBLISHED", id: { not: a.id }, OR: [{ categoryId: a.categoryId }, { tags: { hasSome: a.tags } }] }, take: 3, orderBy: { publishedAt: "desc" } }), wishlistProductIds()]);
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.excerpt, datePublished: a.publishedAt, author: { "@type": a.authorName === "VEYRA Editorial" ? "Organization" : "Person", name: a.authorName }, image: a.coverImage ? `${env.appUrl}${a.coverImage}` : undefined };
  return (
    <article>
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <header className="container-luxe max-w-4xl pt-12 text-center">
        <div className="flex justify-center"><Breadcrumbs items={[{ label: "Journal", href: "/journal" }, { label: a.category.name, href: `/journal?category=${a.category.slug}` }]} /></div>
        <h1 className="display mt-8 text-5xl md:text-6xl">{a.title}</h1>
        <p className="mx-auto mt-6 max-w-2xl text-[17px] text-graphite-500">{a.excerpt}</p>
        <p className="mt-6 text-[12px] uppercase tracking-[0.2em] text-graphite-500">{a.authorName} · {a.publishedAt?.toLocaleDateString("en-IN", { dateStyle: "long" })} · {a.readMinutes} min read</p>
        <div className="mt-4"><SaveArticle articleId={a.id} saved={isSaved} signedIn={!!user} slug={a.slug} /></div>
      </header>
      {a.coverImage && <div className="container-luxe mt-12"><div className="aspect-[21/9] overflow-hidden bg-onyx"><img src={a.coverImage} alt="" className="h-full w-full object-cover" /></div></div>}
      <div className="container-luxe max-w-3xl py-14" id="article-body"><div className="prose-luxe" dangerouslySetInnerHTML={{ __html: renderMarkdown(a.body) }} />
        <aside className="mt-12 border-t border-stone pt-6" aria-label="About the author"><p className="text-[11px] uppercase tracking-[0.18em] text-graphite-500">Written by</p><p className="mt-1 font-serif text-2xl">{a.authorName}</p><p className="mt-1 text-[14px] text-graphite-500">{a.authorBio ?? "The VEYRA editorial team writes from standard gemmological references and the house's own disclosure practices."}</p></aside>
        {a.tags.length > 0 && <div className="mt-10 flex flex-wrap gap-2">{a.tags.map((t) => <span key={t} className="chip border-ivory-300">#{t}</span>)}</div>}
      </div>
      {a.products.length > 0 && <section className="border-t border-ivory-200 bg-ivory-100"><div className="container-luxe py-14"><h2 className="mb-8 font-serif text-3xl">Related pieces</h2><ProductGrid items={a.products.map(toCard)} wishlist={wishlist} /></div></section>}
      {related.length > 0 && <section className="container-luxe py-14"><h2 className="mb-8 font-serif text-3xl">Continue reading</h2><div className="grid gap-8 md:grid-cols-3">{related.map((r) => <Link key={r.id} href={`/journal/${r.slug}`} className="group"><div className="aspect-[16/10] overflow-hidden bg-onyx">{r.coverImage && <img src={r.coverImage} alt="" loading="lazy" className="h-full w-full object-cover" />}</div><h3 className="mt-4 font-serif text-2xl group-hover:text-champagne-700">{r.title}</h3></Link>)}</div></section>}
    </article>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { PageHero } from "@/components/site/page-hero";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.policyPage.findUnique({ where: { slug } });
  return p ? { title: p.title, alternates: { canonical: `/policies/${slug}` } } : {};
}
export default async function Policy({ params }: P) {
  const { slug } = await params;
  const p = await prisma.policyPage.findUnique({ where: { slug } });
  if (!p) notFound();
  const others = await prisma.policyPage.findMany({ select: { slug: true, title: true }, orderBy: { title: "asc" } });
  return (
    <>
      <PageHero eyebrow="Policies" title={p.title} crumbs={[{ label: "Home", href: "/" }, { label: "Policies" }, { label: p.title }]} />
      <section className="container-luxe grid gap-12 py-14 lg:grid-cols-12">
        <aside className="lg:col-span-3"><ul className="space-y-2 text-[13px]">{others.map((o) => <li key={o.slug}><a href={`/policies/${o.slug}`} className={o.slug === slug ? "font-semibold text-onyx" : "text-graphite-500 hover:text-onyx"}>{o.title}</a></li>)}</ul></aside>
        <div className="lg:col-span-9 max-w-3xl">
          {p.requiresLegalReview && <p className="mb-6 border border-champagne bg-champagne-200/40 px-4 py-3 text-[13px]" data-testid="legal-review-banner">This policy is an editable template and has <strong>not yet been approved by a legal professional</strong>.</p>}
          <div className="prose-luxe" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.body) }} />
          <p className="mt-10 text-[12px] text-graphite-500">Last updated {p.updatedAt.toLocaleDateString("en-IN", { dateStyle: "long" })}</p>
        </div>
      </section>
    </>
  );
}

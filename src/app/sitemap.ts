import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { DIAMOND_CATEGORIES, JEWELLERY_CATEGORIES } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.appUrl.replace(/\/$/, "");
  const statics = ["", "/jewellery", "/new-featured", "/engagement-bridal", "/high-jewellery", "/gemstones", "/gemstones/loose", "/gemstones/other-varieties", "/gemstones/explorer", "/diamonds", "/bespoke", "/sourcing", "/concierge", "/concierge/appointment", "/trade", "/about", "/craftsmanship", "/standards", "/contact", "/faq", "/journal"];
  try {
    const [products, articles, guides, policies] = await Promise.all([
      // Demonstration products are excluded from the sitemap (and are noindex).
      prisma.product.findMany({ where: { status: "PUBLISHED", isDemo: false }, select: { slug: true, updatedAt: true } }),
      prisma.journalArticle.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
      prisma.gemstoneGuide.findMany({ select: { slug: true } }),
      prisma.policyPage.findMany({ select: { slug: true, updatedAt: true } }),
    ]);
    return [
      ...statics.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
      ...JEWELLERY_CATEGORIES.map((c) => ({ url: `${base}/jewellery/${c.slug}`, priority: 0.7 })),
      ...DIAMOND_CATEGORIES.map((c) => ({ url: `${base}/diamonds/${c.slug}`, priority: 0.6 })),
      ...guides.map((g) => ({ url: `${base}/gemstones/${g.slug}`, priority: 0.6 })),
      ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, priority: 0.8 })),
      ...articles.map((a) => ({ url: `${base}/journal/${a.slug}`, lastModified: a.updatedAt, priority: 0.5 })),
      ...policies.map((p) => ({ url: `${base}/policies/${p.slug}`, lastModified: p.updatedAt, priority: 0.2 })),
    ];
  } catch {
    return statics.map((p) => ({ url: `${base}${p}` }));
  }
}

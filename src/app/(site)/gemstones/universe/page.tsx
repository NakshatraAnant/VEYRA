import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { GEM_SCIENCE } from "@/lib/gem-science";
import { gemPieceCounts } from "@/lib/gem-counts";
import { GemUniverse } from "@/components/universe/universe";
import { Breadcrumbs } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "The Gemstone Universe", description: "Rotate and compare fifteen gemstones in 3D, with their refractive index, dispersion and hardness.", alternates: { canonical: "/gemstones/universe" } };
export const dynamic = "force-dynamic";

export default async function UniversePage({ searchParams }: { searchParams: Promise<{ gem?: string }> }) {
  const { gem } = await searchParams;
  const [user, guides, counts] = await Promise.all([getCurrentUser(), prisma.gemstoneGuide.findMany({ select: { slug: true } }), gemPieceCounts()]);
  const discovered = user ? (await prisma.discoveredGem.findMany({ where: { userId: user.id }, select: { gemSlug: true } })).map((d) => d.gemSlug) : [];
  const guideSet = new Set(guides.map((g) => g.slug));
  const gems = GEM_SCIENCE.map((g) => ({ ...g, guide: guideSet.has(g.slug), pieces: counts[g.slug] ?? 0 }));
  return (
    <div className="world-universe min-h-screen">
      <div className="container-luxe py-12 md:py-16">
        <div className="[&_a]:text-porcelain/60 [&_span]:text-porcelain/60 [&_[aria-current]]:text-porcelain"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: "The Gemstone Universe" }]} /></div>
        <p className="eyebrow mt-10 text-champagne">World II · Discovery</p>
        <h1 className="display mt-3 text-5xl md:text-7xl">The Gemstone Universe</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-porcelain/70">Fifteen gem species, each rendered with its typical refractive index. The models are generic and their colours illustrative — they are not scans of specific stones.</p>
        <div className="mt-12"><GemUniverse gems={gems} initial={gems.some((g) => g.slug === gem) ? gem! : "emerald"} discovered={discovered} signedIn={!!user} /></div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_DESIGN, validateDesign, type Design } from "@/lib/atelier";
import { AtelierConfigurator } from "@/components/atelier/configurator";
import { Breadcrumbs } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "The Atelier — design in 3D", description: "Design a ring, pendant or earrings in 3D from combinations the VEYRA workshop can make, then request a quotation.", alternates: { canonical: "/atelier" } };
export const dynamic = "force-dynamic";

export default async function AtelierPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const user = await getCurrentUser();
  let initial: Design = DEFAULT_DESIGN;
  let rootId: string | null = null;
  if (from && user) {
    const d = await prisma.savedDesign.findFirst({ where: { id: from, userId: user.id } });
    const v = d && validateDesign(d.selection as Partial<Design>);
    if (d && v && v.ok) { initial = v.design; rootId = d.id; }
  }
  return (
    <div className="world-atelier min-h-screen">
      <div className="container-luxe py-12">
        <div className="[&_a]:text-porcelain/60 [&_span]:text-porcelain/60 [&_[aria-current]]:text-porcelain"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Bespoke", href: "/bespoke" }, { label: "The Atelier" }]} /></div>
        <p className="eyebrow mt-10 text-champagne">World III · Creation</p>
        <h1 className="display mt-3 text-5xl md:text-7xl">The Atelier</h1>
        <p className="mt-4 max-w-2xl text-[15px] text-porcelain/70">Compose a piece from the options our workshop makes. Each saved version is kept, and any version can be sent to the atelier for a formal quotation and consultation. For anything beyond these options, <a href="/bespoke" className="underline">begin a full commission</a>.</p>
        <div className="mt-12"><AtelierConfigurator initial={initial} rootId={rootId} signedIn={!!user} /></div>
      </div>
    </div>
  );
}

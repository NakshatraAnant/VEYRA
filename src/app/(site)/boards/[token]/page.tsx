import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { cardInclude, toCard } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/product-card";

export const metadata: Metadata = { title: "A VEYRA style board", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PublicBoard({ params }: { params: Promise<{ token: string }> }) {
  const b = await prisma.styleBoard.findUnique({ where: { shareToken: (await params).token }, include: { user: { select: { name: true } }, items: { include: { product: { include: cardInclude } } } } });
  if (!b || !b.isPublic) notFound();
  return (
    <section className="container-luxe py-14">
      <p className="eyebrow text-forest">Style board · shared by {b.user.name.split(" ")[0]}</p>
      <h1 className="display mt-3 text-5xl" data-testid="public-board-title">{b.name}</h1>
      <div className="mt-10"><ProductGrid items={b.items.filter((i) => i.product.status === "PUBLISHED").map((i) => toCard(i.product))} wishlist={[]} /></div>
    </section>
  );
}

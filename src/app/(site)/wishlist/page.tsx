import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { findWishlist } from "@/lib/cart";
import { cardInclude, toCard } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/product-card";
import { EmptyState } from "@/components/ui/primitives";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const [wl, user] = await Promise.all([findWishlist(false), getCurrentUser()]);
  const items = wl ? await prisma.wishlistItem.findMany({ where: { wishlistId: wl.id, product: { status: "PUBLISHED" } }, orderBy: { createdAt: "desc" }, include: { product: { include: cardInclude } } }) : [];
  const cards = items.map((i) => toCard(i.product));
  return (
    <section className="container-luxe py-14 md:py-20">
      <h1 className="display text-5xl md:text-6xl">Wishlist</h1>
      {!user && cards.length > 0 && <p className="mt-3 text-[14px] text-graphite-500"><Link href="/account/login?next=/wishlist" className="underline">Sign in</Link> to keep your wishlist across devices.</p>}
      <div className="mt-10" data-testid="wishlist-grid">{cards.length ? <ProductGrid items={cards} wishlist={cards.map((c) => c.id)} /> : <EmptyState title="Nothing saved yet" body="Tap the heart on any piece to save it here." action={{ label: "Explore jewellery", href: "/jewellery" }} />}</div>
    </section>
  );
}

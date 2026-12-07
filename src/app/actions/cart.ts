"use server";
import { tierRank } from "@/lib/experience";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { findCart, findWishlist, toConfigOptions } from "@/lib/cart";
import { validateSelection, type Selection } from "@/lib/configurator";
import { availableQty, isStockTracked } from "@/lib/inventory";
import { getCurrentUser } from "@/lib/auth";

export type CartResult = { ok: boolean; error?: string; count?: number };

export async function addToCart(input: { productId: string; quantity?: number; selection?: Selection }): Promise<CartResult> {
  const qty = Math.max(1, Math.min(10, Math.floor(Number(input.quantity) || 1)));
  const p = await prisma.product.findFirst({ where: { id: String(input.productId), status: "PUBLISHED" }, include: { options: true, inventory: true } });
  if (!p) return { ok: false, error: "This piece is no longer available" };
  if (p.earlyAccessUntil && p.earlyAccessUntil > new Date()) {
    // Early access is a member benefit: Privé (rank 1) and above may reserve before general release.
    const u = await getCurrentUser();
    if ((await tierRank(u?.id)) < 1) return { ok: false, error: `This piece is in Privé early access until ${p.earlyAccessUntil.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}` };
  }
  let selection: Selection = {};
  let configKey = "";
  if (p.configurable && p.options.length) {
    const v = validateSelection(toConfigOptions(p.options), input.selection ?? {});
    if (!v.ok) return { ok: false, error: v.errors[0] };
    selection = input.selection ?? {};
    configKey = v.key;
  } else if (p.ringSizes) {
    const size = input.selection?.RING_SIZE;
    const allowed = p.ringSizes.split(",").map((s) => s.trim());
    if (!size || !allowed.includes(size)) return { ok: false, error: "Please select a ring size" };
    selection = { RING_SIZE: size };
    configKey = `RING_SIZE:${size}`;
  }
  const cart = await findCart(true);
  if (!cart) return { ok: false, error: "Unable to create bag" };
  const existing = await prisma.cartItem.findUnique({ where: { cartId_productId_configKey: { cartId: cart.id, productId: p.id, configKey } } });
  const nextQty = p.isOneOfOne ? 1 : Math.min(10, (existing && !existing.savedForLater ? existing.quantity : 0) + qty);
  if (isStockTracked(p.fulfilment) && availableQty(p.inventory) < nextQty) return { ok: false, error: availableQty(p.inventory) === 0 ? "Currently unavailable" : `Only ${availableQty(p.inventory)} available` };
  await prisma.cartItem.upsert({
    where: { cartId_productId_configKey: { cartId: cart.id, productId: p.id, configKey } },
    create: { cartId: cart.id, productId: p.id, quantity: nextQty, configKey, configuration: { selection } },
    update: { quantity: nextQty, savedForLater: false },
  });
  revalidatePath("/", "layout");
  const count = await prisma.cartItem.aggregate({ where: { cartId: cart.id, savedForLater: false }, _sum: { quantity: true } });
  return { ok: true, count: count._sum.quantity ?? 0 };
}

async function ownedItem(itemId: string) {
  const cart = await findCart(false);
  if (!cart) return null;
  return prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id }, include: { product: { include: { inventory: true } } } });
}

export async function updateCartQuantity(itemId: string, quantity: number): Promise<CartResult> {
  const it = await ownedItem(itemId);
  if (!it) return { ok: false, error: "Item not found" };
  const q = Math.max(1, Math.min(it.product.isOneOfOne ? 1 : 10, Math.floor(quantity)));
  if (isStockTracked(it.product.fulfilment) && availableQty(it.product.inventory) < q) return { ok: false, error: `Only ${availableQty(it.product.inventory)} available` };
  await prisma.cartItem.update({ where: { id: it.id }, data: { quantity: q } });
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCartItem(itemId: string) {
  const it = await ownedItem(itemId);
  if (it) await prisma.cartItem.delete({ where: { id: it.id } });
  revalidatePath("/", "layout");
}

export async function toggleSaveForLater(itemId: string, saved: boolean) {
  const it = await ownedItem(itemId);
  if (it) await prisma.cartItem.update({ where: { id: it.id }, data: { savedForLater: saved } });
  revalidatePath("/", "layout");
}

export async function toggleWishlist(productId: string): Promise<{ ok: boolean; inWishlist: boolean; count: number }> {
  const p = await prisma.product.findFirst({ where: { id: productId, status: "PUBLISHED" }, select: { id: true } });
  if (!p) return { ok: false, inWishlist: false, count: 0 };
  const wl = await findWishlist(true);
  if (!wl) return { ok: false, inWishlist: false, count: 0 };
  const existing = await prisma.wishlistItem.findUnique({ where: { wishlistId_productId: { wishlistId: wl.id, productId } } });
  if (existing) await prisma.wishlistItem.delete({ where: { id: existing.id } });
  else await prisma.wishlistItem.create({ data: { wishlistId: wl.id, productId } });
  const count = await prisma.wishlistItem.count({ where: { wishlistId: wl.id } });
  revalidatePath("/", "layout");
  return { ok: true, inWishlist: !existing, count };
}

export async function recordView(productId: string) {
  const user = await getCurrentUser();
  const { getGuestKey } = await import("@/lib/auth");
  const gk = user ? null : await getGuestKey(false);
  if (!user && !gk) return;
  if (user) await prisma.recentlyViewed.upsert({ where: { userId_productId: { userId: user.id, productId } }, create: { userId: user.id, productId }, update: { viewedAt: new Date() } });
  else await prisma.recentlyViewed.upsert({ where: { guestKey_productId: { guestKey: gk!, productId } }, create: { guestKey: gk!, productId }, update: { viewedAt: new Date() } });
}

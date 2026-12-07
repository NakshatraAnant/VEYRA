import "server-only";
import { prisma } from "./db";
import { getCurrentUser, getGuestKey } from "./auth";
import { toMinor } from "./money";
import { validateSelection, type ConfigOption, type Selection } from "./configurator";
import { availableQty, isStockTracked, availabilityLabel } from "./inventory";
import { tradePriceMinor } from "./pricing";

export async function findCart(create = false) {
  const user = await getCurrentUser();
  if (user) {
    const c = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (c || !create) return c;
    return prisma.cart.create({ data: { userId: user.id } });
  }
  const gk = await getGuestKey(create);
  if (!gk) return null;
  const c = await prisma.cart.findUnique({ where: { guestKey: gk } });
  if (c || !create) return c;
  return prisma.cart.create({ data: { guestKey: gk } });
}

/** Merge guest cart & wishlist into the user's on sign-in. */
export async function mergeGuestData(userId: string) {
  const gk = await getGuestKey(false);
  if (!gk) return;
  const guestCart = await prisma.cart.findUnique({ where: { guestKey: gk }, include: { items: true } });
  if (guestCart && guestCart.items.length) {
    const cart = await prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    for (const it of guestCart.items) {
      await prisma.cartItem.upsert({
        where: { cartId_productId_configKey: { cartId: cart.id, productId: it.productId, configKey: it.configKey } },
        create: { cartId: cart.id, productId: it.productId, quantity: it.quantity, configKey: it.configKey, configuration: it.configuration ?? undefined, savedForLater: it.savedForLater },
        update: {},
      });
    }
    await prisma.cart.delete({ where: { id: guestCart.id } });
  }
  const gw = await prisma.wishlist.findUnique({ where: { guestKey: gk }, include: { items: true } });
  if (gw && gw.items.length) {
    const wl = await prisma.wishlist.upsert({ where: { userId }, create: { userId }, update: {} });
    await prisma.wishlistItem.createMany({ data: gw.items.map((i) => ({ wishlistId: wl.id, productId: i.productId })), skipDuplicates: true });
    await prisma.wishlist.delete({ where: { id: gw.id } });
  }
}

export const toConfigOptions = (opts: { dimension: string; code: string; label: string; priceDelta: unknown; leadTimeDays: number; available: boolean; isDefault: boolean; excludes: string[] }[]): ConfigOption[] =>
  opts.map((o) => ({ dimension: o.dimension, code: o.code, label: o.label, priceDeltaMinor: toMinor(o.priceDelta as string), leadTimeDays: o.leadTimeDays, available: o.available, isDefault: o.isDefault, excludes: o.excludes }));

export async function tradeDiscountFor(userId?: string | null) {
  if (!userId) return 0;
  const t = await prisma.tradeAccount.findUnique({ where: { userId } });
  return t && t.status === "ACTIVE" ? Number(t.discountPercent) : 0;
}

export async function getCartView() {
  const cart = await findCart(false);
  if (!cart) return { cartId: null, lines: [], saved: [], issues: [] as string[], tradeDiscount: 0 };
  const user = await getCurrentUser();
  const tradeDiscount = await tradeDiscountFor(user?.id);
  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: "asc" },
    include: { product: { include: { inventory: true, options: true, media: { where: { type: "IMAGE" }, orderBy: { sortOrder: "asc" }, take: 1 } } } },
  });
  const issues: string[] = [];
  const mapped = items.map((it) => {
    const p = it.product;
    const sel = ((it.configuration as { selection?: Selection } | null)?.selection ?? {}) as Selection;
    let delta = 0;
    let lead = 0;
    let configOk = true;
    let summary: { dimension: string; label: string }[] = [];
    if (p.configurable && p.options.length) {
      const v = validateSelection(toConfigOptions(p.options), sel);
      configOk = v.ok;
      delta = v.priceDeltaMinor;
      lead = v.leadTimeDays;
      summary = v.summary;
    } else if (sel.RING_SIZE) {
      summary = [{ dimension: "RING_SIZE", label: `Size ${sel.RING_SIZE}` }];
    }
    const listUnit = toMinor(p.price) + delta;
    const unitMinor = tradeDiscount ? tradePriceMinor(listUnit, tradeDiscount) : listUnit;
    const avail = availableQty(p.inventory);
    const tracked = isStockTracked(p.fulfilment);
    let problem: string | null = null;
    if (p.status !== "PUBLISHED") problem = "No longer available";
    else if (!configOk) problem = "Selected configuration is no longer supported";
    else if (tracked && avail < it.quantity) problem = avail === 0 ? "Out of stock" : `Only ${avail} available`;
    if (problem && !it.savedForLater) issues.push(`${p.name}: ${problem}`);
    return {
      id: it.id,
      productId: p.id,
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      image: p.media[0]?.url ?? null,
      isDemo: p.isDemo,
      quantity: it.quantity,
      maxQty: tracked ? Math.max(1, Math.min(avail, p.isOneOfOne ? 1 : 10)) : p.isOneOfOne ? 1 : 10,
      unitMinor,
      listUnitMinor: listUnit,
      lineMinor: unitMinor * it.quantity,
      summary,
      selection: sel,
      leadTimeDays: lead,
      availability: availabilityLabel(p.fulfilment, p.inventory, { min: p.dispatchDaysMin + lead, max: p.dispatchDaysMax + lead }).label,
      problem,
      savedForLater: it.savedForLater,
    };
  });
  return { cartId: cart.id, lines: mapped.filter((l) => !l.savedForLater), saved: mapped.filter((l) => l.savedForLater), issues, tradeDiscount };
}

export async function cartCount() {
  const cart = await findCart(false);
  if (!cart) return 0;
  const r = await prisma.cartItem.aggregate({ where: { cartId: cart.id, savedForLater: false }, _sum: { quantity: true } });
  return r._sum.quantity ?? 0;
}

export async function findWishlist(create = false) {
  const user = await getCurrentUser();
  if (user) {
    const w = await prisma.wishlist.findUnique({ where: { userId: user.id } });
    if (w || !create) return w;
    return prisma.wishlist.create({ data: { userId: user.id } });
  }
  const gk = await getGuestKey(create);
  if (!gk) return null;
  const w = await prisma.wishlist.findUnique({ where: { guestKey: gk } });
  if (w || !create) return w;
  return prisma.wishlist.create({ data: { guestKey: gk } });
}

export async function wishlistProductIds() {
  const w = await findWishlist(false);
  if (!w) return [] as string[];
  const items = await prisma.wishlistItem.findMany({ where: { wishlistId: w.id }, select: { productId: true } });
  return items.map((i) => i.productId);
}

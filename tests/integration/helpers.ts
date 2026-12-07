import { prisma } from "@/lib/db";
import type { Fulfilment } from "@prisma/client";

export async function resetDb() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
}

let n = 0;
export async function makeProduct(opts: { onHand?: number; price?: number; fulfilment?: Fulfilment } = {}) {
  n++;
  const cat = await prisma.category.upsert({ where: { slug: "test-rings" }, create: { slug: "test-rings", name: "Test Rings", kind: "JEWELLERY" }, update: {} });
  return prisma.product.create({
    data: {
      sku: `TEST-${Date.now()}-${n}`, slug: `test-${Date.now()}-${n}`, name: `Test piece ${n}`, type: "JEWELLERY", status: "PUBLISHED", isDemo: true,
      categoryId: cat.id, price: opts.price ?? 50000, fulfilment: opts.fulfilment ?? "READY_STOCK",
      inventory: { create: { onHand: opts.onHand ?? 1 } },
    },
  });
}

export async function makeOrder(productId: string, opts: { total?: number; isDemo?: boolean; provider?: string; providerOrderId?: string; reserve?: boolean; expiresInMs?: number } = {}) {
  n++;
  const total = opts.total ?? 50000;
  const order = await prisma.order.create({
    data: {
      number: `TEST-${Date.now()}-${n}`, email: "buyer@example.test", phone: "9999999999", customerName: "Test Buyer",
      subtotal: total, taxTotal: 0, shippingTotal: 0, total, shippingAddress: {}, billingAddress: {}, isDemo: opts.isDemo ?? true,
      paymentProvider: opts.provider ?? "demo", reservationExpiresAt: new Date(Date.now() + (opts.expiresInMs ?? 30 * 60000)),
      items: { create: { productId, sku: "X", name: "Test", unitPrice: total, quantity: 1, lineTotal: total, fulfilment: "READY_STOCK" } },
      payments: { create: { provider: opts.provider ?? "demo", amount: total, currency: "INR", isDemo: opts.isDemo ?? true, providerOrderId: opts.providerOrderId } },
    },
  });
  if (opts.reserve !== false) await prisma.inventory.update({ where: { productId }, data: { reserved: { increment: 1 } } });
  return order;
}

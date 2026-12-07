import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { adjustStock, reserveStock } from "@/lib/inventory";
import { confirmPayment, releaseExpiredReservations, transitionOrder } from "@/lib/orders";
import { nextRef } from "@/lib/refs";
import { makeOrder, makeProduct, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("stock reservation", () => {
  it("never oversells a one-of-one piece under concurrent checkouts", async () => {
    const p = await makeProduct({ onHand: 1 });
    const attempts = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => prisma.$transaction((tx) => reserveStock(tx, p.id, 1, `order-${i}`))));
    const wins = attempts.filter((a) => a.status === "fulfilled" && a.value === true).length;
    expect(wins).toBe(1);
    const inv = await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } });
    expect(inv.reserved).toBe(1);
    expect(inv.onHand).toBe(1);
  });

  it("refuses adjustments below the reserved quantity (DB constraint backed)", async () => {
    const p = await makeProduct({ onHand: 2 });
    await prisma.$transaction((tx) => reserveStock(tx, p.id, 2, "o"));
    await expect(adjustStock(p.id, "ADJUST", -1, "count")).rejects.toThrow();
    await expect(prisma.inventory.update({ where: { productId: p.id }, data: { onHand: 1 } })).rejects.toThrow();
  });
});

describe("payment confirmation", () => {
  it("is idempotent and commits the sale exactly once", async () => {
    const p = await makeProduct({ onHand: 1 });
    const o = await makeOrder(p.id);
    const results = await Promise.allSettled([1, 2, 3].map(() => confirmPayment(o.id, { provider: "demo", amountMinor: 5000000, isDemo: true })));
    const changed = results.filter((r) => r.status === "fulfilled" && r.value.changed).length;
    expect(changed).toBe(1);
    const inv = await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } });
    expect(inv).toMatchObject({ onHand: 0, reserved: 0, sold: 1 });
    const order = await prisma.order.findUniqueOrThrow({ where: { id: o.id }, include: { payments: true, history: true } });
    expect(order.status).toBe("PAYMENT_CONFIRMED");
    expect(order.payments[0].status).toBe("CAPTURED");
    expect(order.history.filter((h) => h.to === "PAYMENT_CONFIRMED")).toHaveLength(1);
  });

  it("rejects mismatched amounts and payment modes", async () => {
    const p = await makeProduct({ onHand: 1 });
    const o = await makeOrder(p.id);
    await expect(confirmPayment(o.id, { provider: "demo", amountMinor: 100, isDemo: true })).rejects.toThrow(/amount/);
    await expect(confirmPayment(o.id, { provider: "razorpay", amountMinor: 5000000, isDemo: false })).rejects.toThrow(/mode/);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe("PENDING_PAYMENT");
  });

  it("releases stock for expired unpaid orders", async () => {
    const p = await makeProduct({ onHand: 1 });
    const o = await makeOrder(p.id, { expiresInMs: -1000 });
    expect(await releaseExpiredReservations()).toBe(1);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe("CANCELLED");
    expect((await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } })).reserved).toBe(0);
  });
});

describe("order transitions", () => {
  it("blocks manual payment confirmation and invalid jumps, allows valid moves", async () => {
    const p = await makeProduct({ onHand: 1 });
    const o = await makeOrder(p.id);
    await expect(transitionOrder(o.id, "PAYMENT_CONFIRMED", "staff")).rejects.toThrow();
    await expect(transitionOrder(o.id, "SHIPPED", "staff")).rejects.toThrow();
    await transitionOrder(o.id, "CANCELLED", "staff", "customer request");
    expect((await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } })).reserved).toBe(0);
  });
});

describe("reference numbers", () => {
  it("are unique under concurrency", async () => {
    const refs = await Promise.all(Array.from({ length: 20 }, () => nextRef("TST")));
    expect(new Set(refs).size).toBe(20);
    expect(refs[0]).toMatch(/^TST-\d{4}-\d{5}$/);
  });
});

describe("cancellation after payment", () => {
  it("restores sellable stock when a paid order is cancelled before dispatch", async () => {
    const p = await makeProduct({ onHand: 1 });
    const o = await makeOrder(p.id);
    await confirmPayment(o.id, { provider: "demo", amountMinor: 5000000, isDemo: true });
    await transitionOrder(o.id, "CANCELLED", "staff");
    expect(await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } })).toMatchObject({ onHand: 1, sold: 0, reserved: 0 });
  });
});

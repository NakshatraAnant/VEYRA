import type { Fulfilment, Prisma } from "@prisma/client";
import { prisma } from "./db";

type Tx = Prisma.TransactionClient;

export interface StockSnapshot { onHand: number; reserved: number }
export const availableQty = (s: StockSnapshot | null | undefined) => (s ? Math.max(0, s.onHand - s.reserved) : 0);

/** Products that consume physical stock. Made-to-order / sourced items are not stock-limited. */
export const isStockTracked = (f: Fulfilment) => f === "READY_STOCK" || f === "ONE_OF_ONE";

export function availabilityLabel(f: Fulfilment, s: StockSnapshot | null | undefined, dispatch: { min: number; max: number }) {
  if (!isStockTracked(f)) {
    return f === "MADE_TO_ORDER"
      ? { state: "made_to_order" as const, label: `Made to order · dispatch in ${dispatch.min}–${dispatch.max} days` }
      : { state: "on_request" as const, label: "Sourced on request · timeline confirmed by concierge" };
  }
  const a = availableQty(s);
  if (a <= 0) return { state: "unavailable" as const, label: s && s.reserved > 0 ? "Reserved" : "Currently unavailable" };
  if (f === "ONE_OF_ONE") return { state: "in_stock" as const, label: "One of one · available" };
  return { state: "in_stock" as const, label: a <= 2 ? `In stock · ${a} available` : "In stock" };
}

/** Atomically reserve stock; returns false if insufficient (prevents overselling under concurrency). */
export async function reserveStock(tx: Tx, productId: string, qty: number, orderId: string) {
  const n = await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = "reserved" + ${qty}, "updatedAt" = now() WHERE "productId" = ${productId} AND "onHand" - "reserved" >= ${qty}`;
  if (n !== 1) return false;
  await tx.inventoryMovement.create({ data: { productId, type: "RESERVE", quantity: qty, orderId, reason: "Checkout reservation" } });
  return true;
}

export async function releaseStock(tx: Tx, productId: string, qty: number, orderId: string, reason: string) {
  await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = GREATEST("reserved" - ${qty}, 0), "updatedAt" = now() WHERE "productId" = ${productId}`;
  await tx.inventoryMovement.create({ data: { productId, type: "RELEASE", quantity: qty, orderId, reason } });
}

/** Convert a reservation into a sale (on verified payment). */
export async function commitSale(tx: Tx, productId: string, qty: number, orderId: string) {
  await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = GREATEST("reserved" - ${qty}, 0), "onHand" = GREATEST("onHand" - ${qty}, 0), "sold" = "sold" + ${qty}, "updatedAt" = now() WHERE "productId" = ${productId}`;
  await tx.inventoryMovement.create({ data: { productId, type: "SELL", quantity: qty, orderId, reason: "Payment confirmed" } });
}

export async function adjustStock(productId: string, type: "RECEIVE" | "ADJUST" | "RETURN_IN" | "INSPECT_IN" | "INSPECT_OUT", qty: number, reason: string, actorId?: string) {
  return prisma.$transaction(async (tx) => {
    const inv = await tx.inventory.upsert({ where: { productId }, create: { productId }, update: {} });
    const data: Prisma.InventoryUpdateInput = {};
    if (type === "RECEIVE") { data.onHand = { increment: qty }; data.receivedAt = inv.receivedAt ?? new Date(); }
    if (type === "ADJUST") {
      const next = inv.onHand + qty;
      if (next < inv.reserved) throw new Error("Adjustment would drop stock below reserved quantity");
      data.onHand = next;
    }
    if (type === "RETURN_IN") { data.returned = { increment: qty }; data.underInspection = { increment: qty }; }
    if (type === "INSPECT_IN") { data.underInspection = { increment: qty }; }
    if (type === "INSPECT_OUT") {
      if (inv.underInspection < qty) throw new Error("Not enough units under inspection");
      data.underInspection = { decrement: qty }; data.onHand = { increment: qty };
    }
    await tx.inventory.update({ where: { productId }, data });
    await tx.inventoryMovement.create({ data: { productId, type, quantity: qty, reason, actorId } });
  });
}

/** Reverse a committed sale (paid order cancelled before dispatch): stock returns to sellable. */
export async function reverseSale(tx: Tx, productId: string, qty: number, orderId: string, reason: string) {
  await tx.$executeRaw`UPDATE "Inventory" SET "onHand" = "onHand" + ${qty}, "sold" = GREATEST("sold" - ${qty}, 0), "updatedAt" = now() WHERE "productId" = ${productId}`;
  await tx.inventoryMovement.create({ data: { productId, type: "ADJUST", quantity: qty, orderId, reason } });
}

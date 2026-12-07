import "server-only";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "./db";
import { nextRef } from "./refs";
import { computeTotals, type DeliveryOption } from "./pricing";
import { fromMinor, toMinor } from "./money";
import { commitSale, isStockTracked, releaseStock, reserveStock, reverseSale } from "./inventory";
import { canTransitionOrder } from "./status";
import { getSetting } from "./settings";
import { getCartView } from "./cart";
import { audit } from "./audit";
import { sendEmail } from "./notify";

export interface AddressInput { fullName: string; phone: string; line1: string; line2?: string; city: string; state: string; postalCode: string; country: string }

export class CheckoutError extends Error {}

const RESERVATION_MINUTES = 30;

export async function createOrderFromCart(input: {
  userId: string | null;
  email: string;
  phone: string;
  name: string;
  shipping: AddressInput;
  billing: AddressInput;
  delivery: DeliveryOption;
  notes?: string;
  provider: string;
  isDemo: boolean;
}) {
  const country = await prisma.country.findUnique({ where: { code: input.shipping.country } });
  if (!country || !country.checkoutEnabled || !country.shippingEnabled) throw new CheckoutError("We do not yet deliver to the selected country. Please contact VEYRA Concierge for international orders.");
  if (country.postalPattern && !new RegExp(country.postalPattern).test(input.shipping.postalCode)) throw new CheckoutError("Please enter a valid postal code");

  const cart = await getCartView();
  if (!cart.cartId || cart.lines.length === 0) throw new CheckoutError("Your bag is empty");
  if (cart.issues.length) throw new CheckoutError(cart.issues.join("; "));
  const pricing = await getSetting("pricing");
  const cfg = { ...pricing, taxRatePercent: Number(country.taxRatePercent) || pricing.taxRatePercent };
  const totals = computeTotals(cart.lines.map((l) => ({ unitMinor: l.unitMinor, quantity: l.quantity })), input.delivery, cfg);

  const trade = input.userId ? await prisma.tradeAccount.findUnique({ where: { userId: input.userId }, select: { id: true, status: true } }) : null;

  const order = await prisma.$transaction(async (tx) => {
    const number = await nextRef("VEY", tx);
    const products = await tx.product.findMany({ where: { id: { in: cart.lines.map((l) => l.productId) } } });
    const o = await tx.order.create({
      data: {
        number,
        userId: input.userId,
        email: input.email.toLowerCase(),
        phone: input.phone,
        customerName: input.name,
        currency: "INR",
        subtotal: fromMinor(totals.subtotal),
        taxTotal: fromMinor(totals.tax),
        shippingTotal: fromMinor(totals.shipping),
        discountTotal: fromMinor(totals.discount),
        total: fromMinor(totals.total),
        shippingAddress: input.shipping as unknown as Prisma.InputJsonValue,
        billingAddress: input.billing as unknown as Prisma.InputJsonValue,
        country: input.shipping.country,
        deliveryPreference: input.delivery,
        notes: input.notes?.slice(0, 1000),
        paymentProvider: input.provider,
        isDemo: input.isDemo,
        tradeAccountId: trade?.status === "ACTIVE" ? trade.id : null,
        reservationExpiresAt: new Date(Date.now() + RESERVATION_MINUTES * 60000),
        history: { create: { to: "PENDING_PAYMENT", note: "Order placed — awaiting payment" } },
      },
    });
    for (const l of cart.lines) {
      const p = products.find((x) => x.id === l.productId)!;
      if (isStockTracked(p.fulfilment)) {
        const ok = await reserveStock(tx, p.id, l.quantity, o.id);
        if (!ok) throw new CheckoutError(`${p.name} has just been reserved by another client and is no longer available`);
      }
      await tx.orderItem.create({
        data: {
          orderId: o.id, productId: p.id, sku: p.sku, name: p.name,
          unitPrice: fromMinor(l.unitMinor), quantity: l.quantity, lineTotal: fromMinor(l.lineMinor),
          configuration: { selection: l.selection, summary: l.summary } as Prisma.InputJsonValue,
          fulfilment: p.fulfilment,
        },
      });
    }
    await tx.payment.create({ data: { orderId: o.id, provider: input.provider, amount: fromMinor(totals.total), currency: "INR", isDemo: input.isDemo } });
    await tx.cartItem.deleteMany({ where: { cartId: cart.cartId!, savedForLater: false } });
    return o;
  });
  await audit(input.userId, "order.created", "Order", order.id, { number: order.number, demo: input.isDemo });
  return order;
}

/**
 * Mark an order paid. Must only be called after (a) a verified provider signature/webhook, or
 * (b) explicit demo confirmation in non-production demo mode. Idempotent.
 */
export async function confirmPayment(orderId: string, p: { provider: string; providerPaymentId?: string; providerOrderId?: string; amountMinor: number; isDemo: boolean }) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
    if (!order) throw new Error("Order not found");
    if (order.status !== "PENDING_PAYMENT") return { order, changed: false };
    if (toMinor(order.total) !== p.amountMinor) throw new Error("Paid amount does not match order total");
    if (order.isDemo !== p.isDemo) throw new Error("Payment mode mismatch");
    // Atomic claim: only one concurrent confirmation can move the order out of PENDING_PAYMENT
    // (the row lock makes competing transactions re-check the WHERE clause and match zero rows).
    const claim = await tx.order.updateMany({ where: { id: order.id, status: "PENDING_PAYMENT" }, data: { status: "PAYMENT_CONFIRMED", reservationExpiresAt: null } });
    if (claim.count !== 1) return { order, changed: false };
    const payment = order.payments.find((x) => x.provider === p.provider && x.status === "CREATED") ?? order.payments[0];
    await tx.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED", providerPaymentId: p.providerPaymentId, providerOrderId: p.providerOrderId ?? payment.providerOrderId } });
    for (const it of order.items) if (isStockTracked(it.fulfilment)) await commitSale(tx, it.productId, it.quantity, order.id);
    const updated = await tx.order.update({ where: { id: order.id }, data: { history: { create: { from: "PENDING_PAYMENT", to: "PAYMENT_CONFIRMED", note: p.isDemo ? "DEMONSTRATION payment confirmed (no money moved)" : `Payment verified via ${p.provider}` } } } });
    for (const it of order.items) await tx.serviceRecord.create({ data: { productId: it.productId, orderItemId: it.id, userId: order.userId, type: "PURCHASE", description: `Purchased under order ${order.number}` } });
    return { order: updated, changed: true };
  });
  if (result.changed) {
    await sendEmail(result.order.email, `VEYRA order ${result.order.number} confirmed`, `Thank you. Your order ${result.order.number} has been confirmed${p.isDemo ? " (DEMONSTRATION — no payment was taken)" : ""}.`);
    if (result.order.userId) await prisma.notification.create({ data: { userId: result.order.userId, title: `Order ${result.order.number} confirmed`, body: "We will keep you informed at every stage.", link: `/account/orders/${result.order.number}` } });
  }
  return result;
}

export async function markPaymentFailed(orderId: string, reason: string) {
  await prisma.payment.updateMany({ where: { orderId, status: "CREATED" }, data: { status: "FAILED", failureReason: reason.slice(0, 300) } });
  // Re-open a CREATED payment row so the customer can retry
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (order && order.status === "PENDING_PAYMENT") await prisma.payment.create({ data: { orderId, provider: order.paymentProvider, amount: order.total, currency: order.currency, isDemo: order.isDemo } });
}

export async function transitionOrder(orderId: string, to: OrderStatus, actorId: string, note?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new Error("Order not found");
    if (!canTransitionOrder(order.status, to, { manual: true })) throw new Error(`Cannot move order from ${order.status} to ${to}`);
    // Conditional update guards against concurrent transitions (e.g. a cancel racing a payment confirmation).
    const claim = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: to } });
    if (claim.count !== 1) throw new Error("The order changed while you were editing it — please reload");
    if (to === "CANCELLED") {
      for (const it of order.items) {
        if (!isStockTracked(it.fulfilment)) continue;
        if (order.status === "PENDING_PAYMENT") await releaseStock(tx, it.productId, it.quantity, order.id, "Order cancelled");
        else await reverseSale(tx, it.productId, it.quantity, order.id, "Paid order cancelled before dispatch — stock restored");
      }
    }
    return tx.order.update({ where: { id: orderId }, data: { history: { create: { from: order.status, to, note, actorId } } } });
  });
}

/** Cancel unpaid orders whose reservation window has lapsed and return their stock. */
export async function releaseExpiredReservations() {
  const expired = await prisma.order.findMany({ where: { status: "PENDING_PAYMENT", reservationExpiresAt: { lt: new Date() } }, include: { items: true }, take: 50 });
  for (const o of expired) {
    await prisma.$transaction(async (tx) => {
      const n = await tx.order.updateMany({ where: { id: o.id, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED", reservationExpiresAt: null } });
      if (n.count !== 1) return;
      for (const it of o.items) if (isStockTracked(it.fulfilment)) await releaseStock(tx, it.productId, it.quantity, o.id, "Payment window expired");
      await tx.orderStatusHistory.create({ data: { orderId: o.id, from: "PENDING_PAYMENT", to: "CANCELLED", note: "Payment window expired — reservation released" } });
      await tx.payment.updateMany({ where: { orderId: o.id, status: "CREATED" }, data: { status: "FAILED", failureReason: "Expired" } });
    });
  }
  return expired.length;
}

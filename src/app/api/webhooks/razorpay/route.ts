import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";
import { confirmPayment, markPaymentFailed } from "@/lib/orders";
import { notifyStaff } from "@/lib/notify";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";

export const runtime = "nodejs";

type RzpEvent = {
  event: string;
  payload: {
    payment?: { entity: { id: string; order_id: string; amount: number; currency: string; status: string; error_description?: string; notes?: Record<string, string> } };
    refund?: { entity: { id: string; payment_id: string; amount: number; status: string } };
  };
};

/**
 * Razorpay webhook. Verifies the HMAC signature over the raw body, de-duplicates by event id
 * (x-razorpay-event-id) and only then mutates state. Payment confirmation checks the amount.
 */
export async function POST(req: Request) {
  if (!env.razorpay.webhookSecret) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  let evt: RzpEvent;
  try { evt = JSON.parse(raw); } catch { return NextResponse.json({ error: "Bad payload" }, { status: 400 }); }
  const eventId = req.headers.get("x-razorpay-event-id") ?? `${evt.event}:${evt.payload.payment?.entity.id ?? evt.payload.refund?.entity.id ?? ""}`;

  try {
    await prisma.paymentEvent.create({ data: { provider: "razorpay", eventId, type: evt.event, payload: JSON.parse(raw) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return NextResponse.json({ ok: true, duplicate: true });
    throw e;
  }

  try {
    if (evt.event === "payment.captured" && evt.payload.payment) {
      const p = evt.payload.payment.entity;
      const payment = await prisma.payment.findUnique({ where: { providerOrderId: p.order_id }, include: { order: true } });
      if (!payment) { await notifyStaff("Razorpay payment for unknown order", `Payment ${p.id} / order ${p.order_id} did not match any VEYRA order.`); return NextResponse.json({ ok: true }); }
      if (payment.order.status === "CANCELLED") {
        await notifyStaff(`Payment received for cancelled order ${payment.order.number}`, `Payment ${p.id} was captured after the reservation expired. Review stock and refund or reinstate manually.`);
        await audit(null, "payment.captured_after_cancel", "Order", payment.orderId, { paymentId: p.id });
        return NextResponse.json({ ok: true });
      }
      if (p.currency !== payment.currency) throw new Error("Currency mismatch");
      await confirmPayment(payment.orderId, { provider: "razorpay", providerPaymentId: p.id, providerOrderId: p.order_id, amountMinor: p.amount, isDemo: false });
    } else if (evt.event === "payment.failed" && evt.payload.payment) {
      const p = evt.payload.payment.entity;
      const payment = await prisma.payment.findUnique({ where: { providerOrderId: p.order_id } });
      if (payment) await markPaymentFailed(payment.orderId, p.error_description ?? "Payment failed");
    } else if (evt.event === "refund.processed" && evt.payload.refund) {
      const r = evt.payload.refund.entity;
      const payment = await prisma.payment.findUnique({ where: { providerPaymentId: r.payment_id } });
      if (payment) {
        const pending = await prisma.refund.findFirst({ where: { orderId: payment.orderId, status: { in: ["PENDING", "PROCESSING"] } }, orderBy: { createdAt: "asc" } });
        if (pending) await prisma.refund.update({ where: { id: pending.id }, data: { status: "COMPLETED", providerRefundId: r.id } });
        else await prisma.refund.create({ data: { orderId: payment.orderId, amount: r.amount / 100, status: "COMPLETED", providerRefundId: r.id, note: "Recorded from Razorpay webhook" } });
        await notifyStaff("Refund processed", `Razorpay refund ${r.id} processed for payment ${r.payment_id}.`);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    // Remove the idempotency record so Razorpay's retry can re-process after the issue is fixed.
    await prisma.paymentEvent.deleteMany({ where: { provider: "razorpay", eventId } });
    await notifyStaff("Razorpay webhook processing failed", `${evt.event} ${eventId}: ${(e as Error).message}`);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

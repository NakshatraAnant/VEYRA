import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hmacSha256Hex } from "@/lib/crypto";
import { POST } from "@/app/api/webhooks/razorpay/route";
import { makeOrder, makeProduct, resetDb } from "./helpers";

const SECRET = process.env.RAZORPAY_WEBHOOK_SECRET!;
beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

function call(body: object, opts: { eventId?: string; sig?: string } = {}) {
  const raw = JSON.stringify(body);
  return POST(new Request("http://localhost/api/webhooks/razorpay", { method: "POST", body: raw, headers: { "x-razorpay-signature": opts.sig ?? hmacSha256Hex(SECRET, raw), "x-razorpay-event-id": opts.eventId ?? "evt_1" } }));
}
const captured = (orderId: string, amount: number) => ({ event: "payment.captured", payload: { payment: { entity: { id: "pay_TEST1", order_id: orderId, amount, currency: "INR", status: "captured" } } } });

describe("Razorpay webhook (simulated, signed with a test secret)", () => {
  it("rejects invalid signatures without side effects", async () => {
    const p = await makeProduct(); const o = await makeOrder(p.id, { isDemo: false, provider: "razorpay", providerOrderId: "order_T1" });
    const res = await call(captured("order_T1", 5000000), { sig: "bad" });
    expect(res.status).toBe(401);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe("PENDING_PAYMENT");
    expect(await prisma.paymentEvent.count()).toBe(0);
  });

  it("confirms a matching payment once and ignores replays", async () => {
    const p = await makeProduct(); const o = await makeOrder(p.id, { isDemo: false, provider: "razorpay", providerOrderId: "order_T2" });
    expect((await call(captured("order_T2", 5000000))).status).toBe(200);
    const replay = await call(captured("order_T2", 5000000));
    expect(await replay.json()).toMatchObject({ duplicate: true });
    const order = await prisma.order.findUniqueOrThrow({ where: { id: o.id }, include: { payments: true } });
    expect(order.status).toBe("PAYMENT_CONFIRMED");
    expect(order.payments[0].providerPaymentId).toBe("pay_TEST1");
    expect((await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } })).sold).toBe(1);
  });

  it("does not confirm when the captured amount differs, and allows a retry", async () => {
    const p = await makeProduct(); const o = await makeOrder(p.id, { isDemo: false, provider: "razorpay", providerOrderId: "order_T3" });
    expect((await call(captured("order_T3", 100), { eventId: "evt_amt" })).status).toBe(500);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe("PENDING_PAYMENT");
    expect(await prisma.paymentEvent.count({ where: { eventId: "evt_amt" } })).toBe(0);
  });

  it("records payment failures", async () => {
    const p = await makeProduct(); const o = await makeOrder(p.id, { isDemo: false, provider: "razorpay", providerOrderId: "order_T4" });
    await call({ event: "payment.failed", payload: { payment: { entity: { id: "pay_F", order_id: "order_T4", amount: 5000000, currency: "INR", status: "failed", error_description: "Card declined" } } } }, { eventId: "evt_fail" });
    const pays = await prisma.payment.findMany({ where: { orderId: o.id } });
    expect(pays.some((x) => x.status === "FAILED" && x.failureReason === "Card declined")).toBe(true);
    expect(pays.some((x) => x.status === "CREATED")).toBe(true); // retry possible
  });
});

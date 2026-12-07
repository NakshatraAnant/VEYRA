"use server";
import { revalidatePath } from "next/cache";
import type { OrderStatus, ReturnStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { act, bool, num, str } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { transitionOrder } from "@/lib/orders";
import { adjustStock, isStockTracked } from "@/lib/inventory";
import { canTransitionOrder, ORDER_STATUS_LABEL } from "@/lib/status";
import { notifyCustomer, sendEmail } from "@/lib/notify";
import { toMinor } from "@/lib/money";
import type { FormState } from "@/lib/validation";

const CUSTOMER_FACING: OrderStatus[] = ["PROCESSING", "AWAITING_PROCUREMENT", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED", "REFUND_PROCESSING", "REFUNDED"];

export async function changeOrderStatus(orderId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("orders.edit", async (user) => {
    const to = str(fd, "to", 40) as OrderStatus | null;
    if (!to) return { ok: false, error: "Choose a status" };
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { shipments: true } });
    if (!order) throw new Error("Order not found");
    if (!canTransitionOrder(order.status, to, { manual: true })) return { ok: false, error: `Not allowed: ${ORDER_STATUS_LABEL[order.status]} → ${ORDER_STATUS_LABEL[to]}` };
    if (to === "SHIPPED" && !order.shipments.length) {
      const carrier = str(fd, "carrier", 80);
      if (!carrier) return { ok: false, error: "Add the carrier (and tracking number) to mark as shipped" };
      const exportDocsRef = str(fd, "exportDocsRef", 120);
      if (order.country !== "IN" && !exportDocsRef) return { ok: false, error: "International shipments need an export documentation reference" };
      await prisma.shipment.create({ data: { orderId, carrier, trackingNumber: str(fd, "trackingNumber", 80), trackingUrl: str(fd, "trackingUrl", 400), exportDocsRef, status: "IN_TRANSIT", shippedAt: new Date(), insuredValue: order.total } });
    }
    if (to === "DELIVERED") await prisma.shipment.updateMany({ where: { orderId, deliveredAt: null }, data: { status: "DELIVERED", deliveredAt: new Date() } });
    await transitionOrder(orderId, to, user.id, str(fd, "note", 500) ?? undefined);
    if (CUSTOMER_FACING.includes(to)) {
      await notifyCustomer(order.userId, `Order ${order.number}: ${ORDER_STATUS_LABEL[to]}`, `Your order is now ${ORDER_STATUS_LABEL[to].toLowerCase()}.`, `/account/orders/${order.number}`);
      await sendEmail(order.email, `VEYRA order ${order.number} — ${ORDER_STATUS_LABEL[to]}`, `Your order ${order.number} is now: ${ORDER_STATUS_LABEL[to]}.`);
    }
    await audit(user.id, "order.status", "Order", orderId, { from: order.status, to });
    revalidatePath(`/admin/orders/${orderId}`); revalidatePath("/admin/orders");
    return { ok: true, message: `Order moved to ${ORDER_STATUS_LABEL[to]}` };
  });
}

export async function addShipment(orderId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("orders.edit", async (user) => {
    const carrier = str(fd, "carrier", 80);
    if (!carrier) return { ok: false, error: "Carrier is required" };
    const url = str(fd, "trackingUrl", 400);
    if (url && !/^https?:\/\//.test(url)) return { ok: false, error: "Tracking URL must start with http(s)://" };
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { country: true } });
    const exportDocsRef = str(fd, "exportDocsRef", 120);
    if (order && order.country !== "IN" && !exportDocsRef) return { ok: false, error: "International shipments need an export documentation reference (shipping bill / commercial invoice number)" };
    await prisma.shipment.create({ data: { orderId, carrier, trackingNumber: str(fd, "trackingNumber", 80), trackingUrl: url, exportDocsRef, status: "CREATED" } });
    await audit(user.id, "order.shipment", "Order", orderId, { carrier });
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, message: "Shipment recorded" };
  });
}

export async function reviewReturn(returnId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("refunds.manage", async (user) => {
    const status = str(fd, "status", 20) as ReturnStatus | null;
    const r = await prisma.returnRequest.findUnique({ where: { id: returnId }, include: { order: { include: { items: true } } } });
    if (!r || !status) throw new Error("Return not found");
    const flow: Record<ReturnStatus, ReturnStatus[]> = { REQUESTED: ["APPROVED", "REJECTED"], APPROVED: ["RECEIVED", "REJECTED"], RECEIVED: ["INSPECTED"], INSPECTED: ["COMPLETED"], REJECTED: [], COMPLETED: [] };
    if (!flow[r.status].includes(status)) return { ok: false, error: `Cannot move return from ${r.status} to ${status}` };
    await prisma.returnRequest.update({ where: { id: returnId }, data: { status, inspectionNotes: str(fd, "inspectionNotes", 2000) ?? r.inspectionNotes, refundEligible: status === "INSPECTED" ? bool(fd, "refundEligible") : r.refundEligible } });
    if (status === "REJECTED" && r.order.status === "RETURN_REQUESTED") await transitionOrder(r.orderId, "DELIVERED", user.id, "Return request declined");
    if (status === "RECEIVED") {
      for (const it of r.order.items) if (isStockTracked(it.fulfilment)) await adjustStock(it.productId, "RETURN_IN", it.quantity, `Return received for ${r.order.number}`, user.id);
      if (r.order.status === "RETURN_REQUESTED") await transitionOrder(r.orderId, "RETURNED", user.id, "Returned item received — under inspection");
    }
    await notifyCustomer(r.userId, `Return update for ${r.order.number}`, `Your return is now ${status.toLowerCase()}.`, `/account/orders/${r.order.number}`);
    await audit(user.id, "return.status", "ReturnRequest", returnId, { to: status });
    revalidatePath("/admin/returns"); revalidatePath(`/admin/orders/${r.orderId}`);
    return { ok: true, message: "Return updated" };
  });
}

/**
 * Records a refund. Demo orders: recorded as completed with no money movement.
 * Live orders: recorded as PENDING — the refund must be issued in the payment provider (Razorpay dashboard/API);
 * it is completed by the verified `refund.processed` webhook or by entering the provider refund reference.
 */
export async function createRefund(orderId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("refunds.manage", async (user) => {
    const amount = num(fd, "amount");
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { refunds: true, returns: { orderBy: { createdAt: "desc" }, take: 1 } } });
    if (!order) throw new Error("Order not found");
    if (!amount || amount <= 0) return { ok: false, error: "Enter a refund amount" };
    const already = order.refunds.filter((f) => f.status !== "FAILED").reduce((s, f) => s + toMinor(f.amount), 0);
    if (toMinor(amount) + already > toMinor(order.total)) return { ok: false, error: "Refunds cannot exceed the order total" };
    if (!["CANCELLED", "RETURNED", "REFUND_PROCESSING"].includes(order.status)) return { ok: false, error: "Refunds can be raised for cancelled or returned orders" };
    const paid = await prisma.payment.findFirst({ where: { orderId, status: { in: ["CAPTURED", "PARTIALLY_REFUNDED"] } } });
    if (!paid) return { ok: false, error: "No captured payment exists for this order — nothing to refund" };
    await prisma.refund.create({ data: { orderId, returnId: order.returns[0]?.id ?? null, amount, status: order.isDemo ? "COMPLETED" : "PENDING", note: order.isDemo ? "Demonstration order — recorded only, no money moved" : `Issue via ${paid.provider} dashboard/API; completes on verified webhook. ${str(fd, "note", 300) ?? ""}`.trim() } });
    if (order.status !== "REFUND_PROCESSING") await transitionOrder(orderId, "REFUND_PROCESSING", user.id, `Refund of ₹${amount} raised`);
    if (order.isDemo && toMinor(amount) + already === toMinor(order.total)) {
      await prisma.payment.update({ where: { id: paid.id }, data: { status: "REFUNDED" } });
      await transitionOrder(orderId, "REFUNDED", user.id, "Demonstration refund recorded");
    }
    await audit(user.id, "refund.create", "Order", orderId, { amount, demo: order.isDemo });
    revalidatePath(`/admin/orders/${orderId}`); revalidatePath("/admin/returns");
    return { ok: true, message: order.isDemo ? "Demo refund recorded" : "Refund recorded as pending — issue it in the payment provider" };
  });
}

export async function completeRefund(refundId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("refunds.manage", async (user) => {
    const ref = str(fd, "providerRefundId", 80);
    if (!ref) return { ok: false, error: "Enter the provider refund reference (e.g. rfnd_…) from the payment dashboard" };
    const f = await prisma.refund.update({ where: { id: refundId }, data: { status: "COMPLETED", providerRefundId: ref } });
    const order = await prisma.order.findUnique({ where: { id: f.orderId }, include: { refunds: true } });
    if (order) {
      const done = order.refunds.filter((x) => x.status === "COMPLETED").reduce((s, x) => s + toMinor(x.amount), 0);
      await prisma.payment.updateMany({ where: { orderId: order.id, status: { in: ["CAPTURED", "PARTIALLY_REFUNDED"] } }, data: { status: done >= toMinor(order.total) ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
      if (done >= toMinor(order.total) && order.status === "REFUND_PROCESSING") await transitionOrder(order.id, "REFUNDED", user.id, `Refund completed (${ref})`);
      await notifyCustomer(order.userId, `Refund issued for ${order.number}`, "Your refund has been processed by our payment provider. Bank timelines may vary.", `/account/orders/${order.number}`);
    }
    await audit(user.id, "refund.complete", "Refund", refundId, { ref });
    revalidatePath(`/admin/orders/${f.orderId}`);
    return { ok: true, message: "Refund marked completed" };
  });
}

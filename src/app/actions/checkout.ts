"use server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser, clientIp } from "@/lib/auth";
import { checkoutSchema, zodErrors, type FormState } from "@/lib/validation";
import { CheckoutError, confirmPayment, createOrderFromCart, markPaymentFailed, releaseExpiredReservations } from "@/lib/orders";
import { activeProvider } from "@/lib/payments";
import { verifyCheckoutSignature } from "@/lib/payments/razorpay";
import { demoPaymentsAllowed } from "@/lib/env";
import { orderToken, verifyOrderToken } from "@/lib/order-access";
import { toMinor } from "@/lib/money";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

const addr = (fd: FormData, p: string) => ({
  fullName: fd.get(`${p}.fullName`), phone: fd.get(`${p}.phone`), line1: fd.get(`${p}.line1`), line2: fd.get(`${p}.line2`) || undefined,
  city: fd.get(`${p}.city`), state: fd.get(`${p}.state`), postalCode: fd.get(`${p}.postalCode`), country: fd.get(`${p}.country`) || "IN",
});

export async function placeOrder(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!rateLimit(`checkout:${ip}`, 10, 10 * 60_000).ok) return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  await releaseExpiredReservations();
  const billingSame = fd.get("billingSame") === "on";
  const parsed = checkoutSchema.safeParse({
    email: fd.get("email"), phone: fd.get("phone"), name: fd.get("shipping.fullName"),
    shipping: addr(fd, "shipping"), billingSame, billing: billingSame ? undefined : addr(fd, "billing"),
    delivery: fd.get("delivery") || "STANDARD_INSURED", notes: fd.get("notes") || undefined, acceptTerms: fd.get("acceptTerms") === "on",
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const provider = activeProvider();
  if (!provider) return { ok: false, error: "Online payment is not yet configured. Please contact VEYRA Concierge to complete your purchase." };
  const user = await getCurrentUser();
  const d = parsed.data;
  let order;
  try {
    order = await createOrderFromCart({ userId: user?.id ?? null, email: d.email, phone: d.phone, name: d.name, shipping: d.shipping, billing: d.billing ?? d.shipping, delivery: d.delivery, notes: d.notes, provider: provider.id, isDemo: provider.id === "demo" });
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "We could not place your order. Please try again." };
  }
  if (user && fd.get("saveAddress") === "on") {
    const count = await prisma.address.count({ where: { userId: user.id } });
    if (count < 10) await prisma.address.create({ data: { userId: user.id, ...d.shipping, isDefault: count === 0 } });
  }
  try {
    const init = await provider.createPayment({ orderId: order.id, orderNumber: order.number, amountMinor: toMinor(order.total), currency: order.currency, email: order.email, phone: order.phone, name: order.customerName });
    if (init.providerOrderId) await prisma.payment.updateMany({ where: { orderId: order.id, status: "CREATED" }, data: { providerOrderId: init.providerOrderId } });
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Your order was created but payment could not be initiated. Please retry from your order page.", ref: order.number };
  }
  return { ok: true, redirectTo: `/checkout/pay/${order.number}?t=${orderToken(order.number)}` };
}

async function loadAuthorisedOrder(number: string, t: string) {
  const order = await prisma.order.findUnique({ where: { number } });
  if (!order) throw new Error("Order not found");
  const user = await getCurrentUser();
  if (!(verifyOrderToken(number, t) || (user && order.userId === user.id))) throw new Error("Not authorised");
  return order;
}

/** DEMONSTRATION ONLY: simulates a successful payment in local development. Never available in production. */
export async function confirmDemoPayment(number: string, t: string) {
  if (!demoPaymentsAllowed()) throw new Error("Demo payments are disabled");
  const order = await loadAuthorisedOrder(number, t);
  if (!order.isDemo) throw new Error("Not a demonstration order");
  await confirmPayment(order.id, { provider: "demo", providerPaymentId: `demo_${order.number}_${Date.now()}`, amountMinor: toMinor(order.total), isDemo: true });
  await audit(order.userId, "payment.demo_confirmed", "Order", order.id);
  redirect(`/order/${number}?t=${t}`);
}

export async function failDemoPayment(number: string, t: string) {
  if (!demoPaymentsAllowed()) throw new Error("Demo payments are disabled");
  const order = await loadAuthorisedOrder(number, t);
  await markPaymentFailed(order.id, "Simulated failure (demonstration)");
  redirect(`/checkout/pay/${number}?t=${t}&failed=1`);
}

export async function verifyRazorpayPayment(input: { number: string; t: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  const order = await loadAuthorisedOrder(input.number, input.t);
  if (!verifyCheckoutSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    await audit(order.userId, "payment.signature_invalid", "Order", order.id);
    return { ok: false, error: "Payment could not be verified. If money was debited, it will be reconciled automatically or refunded." };
  }
  const payment = await prisma.payment.findFirst({ where: { orderId: order.id, providerOrderId: input.razorpay_order_id } });
  if (!payment) return { ok: false, error: "Payment record not found" };
  await confirmPayment(order.id, { provider: "razorpay", providerOrderId: input.razorpay_order_id, providerPaymentId: input.razorpay_payment_id, amountMinor: toMinor(order.total), isDemo: false });
  return { ok: true };
}

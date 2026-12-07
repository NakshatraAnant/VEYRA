import { env } from "../env";
import { hmacSha256Hex, safeEqual } from "../crypto";
import type { PaymentProvider } from "./types";

export const razorpayConfigured = () => !!(env.razorpay.keyId && env.razorpay.keySecret);

export const razorpay: PaymentProvider = {
  id: "razorpay",
  label: "Razorpay (UPI, cards, netbanking)",
  async createPayment({ orderNumber, amountMinor, currency, email, phone, name }) {
    if (!razorpayConfigured()) throw new Error("Razorpay credentials are not configured");
    const auth = Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountMinor, currency, receipt: orderNumber, notes: { orderNumber } }),
    });
    if (!res.ok) throw new Error(`Razorpay order creation failed (${res.status})`);
    const data = (await res.json()) as { id: string };
    return {
      provider: "razorpay",
      orderNumber,
      amountMinor,
      currency,
      providerOrderId: data.id,
      client: { key: env.razorpay.keyId, order_id: data.id, amount: amountMinor, currency, name: "VEYRA", prefill_email: email, prefill_contact: phone, prefill_name: name },
    };
  },
};

/** Checkout callback signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  if (!env.razorpay.keySecret) return false;
  return safeEqual(hmacSha256Hex(env.razorpay.keySecret, `${orderId}|${paymentId}`), signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook_secret). */
export function verifyWebhookSignature(rawBody: string, signature: string, secret = env.razorpay.webhookSecret) {
  if (!secret || !signature) return false;
  return safeEqual(hmacSha256Hex(secret, rawBody), signature);
}

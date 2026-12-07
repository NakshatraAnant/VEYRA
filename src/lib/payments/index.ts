import { demoPaymentsAllowed, env } from "../env";
import { razorpay, razorpayConfigured } from "./razorpay";
import type { PaymentProvider } from "./types";

/** Local demonstration provider. Never available in production. No money moves. */
const demo: PaymentProvider = {
  id: "demo",
  label: "Demonstration payment (no real charge)",
  async createPayment({ orderNumber, amountMinor, currency }) {
    if (!demoPaymentsAllowed()) throw new Error("Demo payments are disabled");
    return { provider: "demo", orderNumber, amountMinor, currency, client: { mode: "demo" } };
  },
};

export function activeProvider(): PaymentProvider | null {
  if (env.paymentMode === "razorpay" && razorpayConfigured()) return razorpay;
  if (demoPaymentsAllowed()) return demo;
  return null;
}

export interface PaymentInit {
  provider: "demo" | "razorpay";
  orderNumber: string;
  amountMinor: number;
  currency: string;
  /** Data the browser needs to start payment (never contains secrets). */
  client: Record<string, string | number>;
  providerOrderId?: string;
}

export interface PaymentProvider {
  id: "demo" | "razorpay";
  label: string;
  createPayment(input: { orderId: string; orderNumber: string; amountMinor: number; currency: string; email: string; phone: string; name: string }): Promise<PaymentInit>;
}

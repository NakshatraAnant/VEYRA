// Central, typed access to environment configuration. Server-only.
export const env = {
  appUrl: process.env.APP_URL || "http://localhost:3000",
  /** Production unless APP_ENV explicitly says otherwise (lets a local `next start` keep demo mode). */
  isProd: process.env.APP_ENV ? process.env.APP_ENV === "production" : process.env.NODE_ENV === "production",
  sessionSecret: process.env.SESSION_SECRET || "",
  encryptionKey: process.env.DATA_ENCRYPTION_KEY || "",
  paymentMode: (process.env.PAYMENT_MODE || "demo") as "demo" | "razorpay",
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  },
  email: { provider: process.env.EMAIL_PROVIDER || "console", from: process.env.EMAIL_FROM || "concierge@veyra.example", resendKey: process.env.RESEND_API_KEY || "" },
  whatsapp: { phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "", token: process.env.WHATSAPP_ACCESS_TOKEN || "", displayNumber: process.env.WHATSAPP_DISPLAY_NUMBER || "" },
  storage: {
    driver: (process.env.STORAGE_DRIVER || "local") as "local" | "r2",
    r2: { accountId: process.env.R2_ACCOUNT_ID || "", accessKeyId: process.env.R2_ACCESS_KEY_ID || "", secret: process.env.R2_SECRET_ACCESS_KEY || "", bucket: process.env.R2_BUCKET || "", publicUrl: process.env.R2_PUBLIC_URL || "" },
  },
  shippingProvider: process.env.SHIPPING_PROVIDER || "manual",
  crmWebhookUrl: process.env.CRM_WEBHOOK_URL || "",
};

/** Demo payments are never allowed in production builds. */
export function demoPaymentsAllowed() {
  return env.paymentMode === "demo" && !env.isProd;
}

export function integrationStatus() {
  return {
    payments: env.paymentMode === "razorpay" && env.razorpay.keyId && env.razorpay.keySecret ? "Razorpay configured" : demoPaymentsAllowed() ? "Demo mode (local only)" : "NOT CONFIGURED",
    razorpayWebhook: env.razorpay.webhookSecret ? "Configured" : "Pending configuration",
    email: env.email.provider === "resend" && env.email.resendKey ? "Resend configured" : "Console/log only (pending configuration)",
    whatsapp: env.whatsapp.token && env.whatsapp.phoneNumberId ? "Configured" : "Pending configuration",
    storage: env.storage.driver === "r2" && env.storage.r2.bucket ? "Cloudflare R2" : "Local disk (development)",
    shipping: env.shippingProvider === "manual" ? "Manual tracking entry" : env.shippingProvider,
    crm: env.crmWebhookUrl ? "Webhook configured" : "Pending configuration",
  };
}

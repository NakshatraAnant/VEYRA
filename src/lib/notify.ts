import { prisma } from "./db";
import { env } from "./env";

/**
 * Notification abstraction. Without credentials every message is persisted to
 * OutboundMessage with status LOGGED / PENDING_CONFIG so nothing is silently lost.
 */
export async function sendEmail(to: string, subject: string, body: string) {
  if (env.email.provider === "resend" && env.email.resendKey) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.email.resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.email.from, to, subject, text: body }),
      });
      await prisma.outboundMessage.create({ data: { channel: "EMAIL", to, subject, body, status: r.ok ? "SENT" : "FAILED", error: r.ok ? null : await r.text() } });
      return r.ok;
    } catch (e) {
      await prisma.outboundMessage.create({ data: { channel: "EMAIL", to, subject, body, status: "FAILED", error: String(e) } });
      return false;
    }
  }
  if (!env.isProd) console.info(`[email:dev] → ${to} | ${subject}\n${body}`);
  await prisma.outboundMessage.create({ data: { channel: "EMAIL", to, subject, body, status: env.isProd ? "PENDING_CONFIG" : "LOGGED" } });
  return false;
}

export async function sendWhatsApp(to: string, body: string) {
  if (env.whatsapp.token && env.whatsapp.phoneNumberId) {
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${env.whatsapp.phoneNumberId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.whatsapp.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
      });
      await prisma.outboundMessage.create({ data: { channel: "WHATSAPP", to, body, status: r.ok ? "SENT" : "FAILED", error: r.ok ? null : await r.text() } });
      return r.ok;
    } catch (e) {
      await prisma.outboundMessage.create({ data: { channel: "WHATSAPP", to, body, status: "FAILED", error: String(e) } });
      return false;
    }
  }
  await prisma.outboundMessage.create({ data: { channel: "WHATSAPP", to, body, status: "PENDING_CONFIG" } });
  return false;
}

export async function pushToCrm(event: string, payload: Record<string, unknown>) {
  if (!env.crmWebhookUrl) return false;
  try {
    const r = await fetch(env.crmWebhookUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event, payload }) });
    await prisma.outboundMessage.create({ data: { channel: "CRM", to: env.crmWebhookUrl, subject: event, body: JSON.stringify(payload).slice(0, 4000), status: r.ok ? "SENT" : "FAILED" } });
    return r.ok;
  } catch {
    return false;
  }
}

export async function notifyStaff(subject: string, body: string) {
  const staff = await prisma.user.findMany({ where: { role: { in: ["SUPER_ADMIN", "CONCIERGE"] }, isActive: true }, select: { id: true } });
  if (staff.length) await prisma.notification.createMany({ data: staff.map((s) => ({ userId: s.id, title: subject, body: body.slice(0, 500), link: "/admin/enquiries" })) });
}

export async function notifyCustomer(userId: string | null | undefined, title: string, body: string, link?: string) {
  if (!userId) return;
  await prisma.notification.create({ data: { userId, title, body, link } });
}

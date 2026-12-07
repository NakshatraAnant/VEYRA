import "server-only";
import { prisma } from "./db";
import { availableQty } from "./inventory";
import { notifyCustomer, sendEmail } from "./notify";
import { formatMoney, toMinor } from "./money";

type Prefs = { occasionReminders?: boolean; alertEmails?: boolean };

/**
 * Consent-respecting retention jobs. Occasion reminders go only to clients who switched them on.
 * Product alerts are always shown in the account (the client asked for them); email is sent only with the alert-email preference.
 */
export async function runRetentionJobs(now = new Date()) {
  let reminders = 0, alerts = 0;
  const occasions = await prisma.occasion.findMany({ include: { user: { select: { id: true, email: true, isActive: true, profile: { select: { preferences: true } } } } } });
  for (const o of occasions) {
    const prefs = (o.user.profile?.preferences ?? {}) as Prefs;
    if (!o.user.isActive || !prefs.occasionReminders) continue;
    let next = new Date(now.getFullYear(), o.month - 1, o.day);
    if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next = new Date(now.getFullYear() + 1, o.month - 1, o.day);
    const days = Math.ceil((+next - +now) / 864e5);
    if (days > o.remindDaysBefore) continue;
    if (o.lastRemindedAt && +now - +o.lastRemindedAt < 200 * 864e5) continue;
    await notifyCustomer(o.user.id, `${o.label} is in ${days} day${days === 1 ? "" : "s"}`, "A gentle reminder you asked for. Our concierge can help with a gift or a commission.", "/gifts");
    await prisma.occasion.update({ where: { id: o.id }, data: { lastRemindedAt: now } });
    reminders++;
  }
  const pending = await prisma.productAlert.findMany({ where: { notifiedAt: null }, include: { product: { include: { inventory: true } }, user: { select: { id: true, email: true, profile: { select: { preferences: true } } } } } });
  for (const a of pending) {
    const p = a.product;
    const fire = a.kind === "BACK_IN_STOCK" ? p.status === "PUBLISHED" && availableQty(p.inventory) > 0 : toMinor(p.price) !== toMinor(a.priceAtSave);
    if (!fire) continue;
    const title = a.kind === "BACK_IN_STOCK" ? `${p.name} is available again` : `Price update: ${p.name}`;
    const body = a.kind === "BACK_IN_STOCK" ? "A piece you are watching can be ordered again." : `Now ${formatMoney(p.price, "INR")} (was ${formatMoney(a.priceAtSave, "INR")} when you started watching).`;
    await notifyCustomer(a.user.id, title, body, `/product/${p.slug}`);
    if (((a.user.profile?.preferences ?? {}) as Prefs).alertEmails) await sendEmail(a.user.email, title, body);
    await prisma.productAlert.update({ where: { id: a.id }, data: { notifiedAt: now } });
    alerts++;
  }
  return { reminders, alerts };
}

"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { CURRENCY_COOKIE } from "@/lib/currency";
import { requireUser } from "@/lib/auth";
import { addressSchema, formToObject, zodErrors, type FormState } from "@/lib/validation";

export async function setCurrency(code: string) {
  const c = await prisma.currency.findFirst({ where: { code, enabled: true } });
  const jar = await cookies();
  jar.set(CURRENCY_COOKIE, c ? c.code : "INR", { path: "/", sameSite: "lax", maxAge: 365 * 86400 });
  revalidatePath("/", "layout");
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(fd.get("name") || "").trim().slice(0, 120);
  const phone = String(fd.get("phone") || "").trim().slice(0, 30) || null;
  if (!name) return { ok: false, error: "Name is required" };
  await prisma.user.update({ where: { id: user.id }, data: { name, phone } });
  await prisma.customerProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, marketingConsent: fd.get("marketingConsent") === "on", analyticsConsent: fd.get("analyticsConsent") === "on" },
    update: { marketingConsent: fd.get("marketingConsent") === "on", analyticsConsent: fd.get("analyticsConsent") === "on" },
  });
  revalidatePath("/account");
  return { ok: true, message: "Profile updated" };
}

export async function addAddress(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = addressSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const isDefault = fd.get("isDefault") === "on";
  if (isDefault) await prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
  const count = await prisma.address.count({ where: { userId: user.id } });
  if (count >= 10) return { ok: false, error: "You can save up to 10 addresses" };
  await prisma.address.create({ data: { ...parsed.data, userId: user.id, label: String(fd.get("label") || "").slice(0, 40) || null, isDefault: isDefault || count === 0 } });
  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved" };
}

export async function deleteAddress(id: string) {
  const user = await requireUser();
  await prisma.address.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/account/addresses");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/account");
}

export async function deleteAccountRequest(): Promise<FormState> {
  const user = await requireUser();
  await prisma.conciergeEnquiry.create({ data: { ref: `DEL-${Date.now()}`, userId: user.id, type: "GENERAL", name: user.name, email: user.email, message: "Customer requested account and personal data deletion (privacy request).", channel: "WEBSITE" } });
  return { ok: true, message: "Your deletion request has been logged. Our team will confirm by email." };
}

export async function respondToQuotation(id: string, accept: boolean) {
  const user = await requireUser();
  const q = await prisma.quotation.findUnique({ where: { id } });
  if (!q || q.status !== "SENT") throw new Error("Quotation not available");
  // Ownership check against the underlying enquiry
  const owned = q.entityType === "BESPOKE" ? await prisma.bespokeProject.findFirst({ where: { id: q.entityId, OR: [{ userId: user.id }, { email: user.email }] } })
    : q.entityType === "SOURCING" ? await prisma.sourcingRequest.findFirst({ where: { id: q.entityId, OR: [{ userId: user.id }, { email: user.email }] } }) : null;
  if (!owned) throw new Error("Not authorised");
  await prisma.quotation.update({ where: { id }, data: { status: accept ? "ACCEPTED" : "DECLINED" } });
  await prisma.activity.create({ data: { entityType: q.entityType, entityId: q.entityId, kind: "STATUS", message: `Customer ${accept ? "ACCEPTED" : "DECLINED"} quotation ${q.ref} online`, actorId: user.id } });
  if (accept && q.entityType === "BESPOKE") await prisma.bespokeProject.update({ where: { id: q.entityId }, data: { approvalRecordedAt: new Date(), approvalNote: `Quotation ${q.ref} accepted online by customer` } });
  if (q.entityType === "SOURCING") await prisma.sourcingRequest.update({ where: { id: q.entityId }, data: { customerDecision: `${accept ? "Accepted" : "Declined"} ${q.ref} online`, status: accept ? "CUSTOMER_ACCEPTED" : "CUSTOMER_DECLINED" } });
  revalidatePath("/account/enquiries");
}

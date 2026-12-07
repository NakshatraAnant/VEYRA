"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { act, bool, fileOf, num, str } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { saveUpload } from "@/lib/storage";
import { randomToken, sha256 } from "@/lib/crypto";
import { hashPassword } from "@/lib/auth";
import { sendEmail } from "@/lib/notify";
import { env } from "@/lib/env";
import { articleSchema, formToObject, zodErrors, type FormState } from "@/lib/validation";

export async function saveArticle(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  let createdId: string | null = null;
  const res = await act("content.edit", async (user) => {
    const parsed = articleSchema.safeParse(formToObject(fd));
    if (!parsed.success) return zodErrors(parsed.error);
    const d = parsed.data;
    const cover = fileOf(fd, "coverFile");
    const coverImage = cover ? (await saveUpload(cover, "image", "journal")).url : d.coverImage || null;
    const clash = await prisma.journalArticle.findFirst({ where: { slug: d.slug, NOT: id ? { id } : undefined } });
    if (clash) return { ok: false, error: "Slug already in use", fieldErrors: { slug: "In use" } };
    const productIds = fd.getAll("productIds").map(String).filter(Boolean).slice(0, 12);
    const prev = id ? await prisma.journalArticle.findUnique({ where: { id } }) : null;
    const data = { title: d.title, slug: d.slug, excerpt: d.excerpt, body: d.body, categoryId: d.categoryId, tags: d.tags.split(",").map((t) => t.trim()).filter(Boolean), coverImage, status: d.status, seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null, readMinutes: d.readMinutes, authorName: str(fd, "authorName", 80) ?? "VEYRA Editorial", authorBio: str(fd, "authorBio", 500), publishedAt: d.status === "PUBLISHED" ? (prev?.publishedAt ?? new Date()) : prev?.publishedAt ?? null, products: { set: productIds.map((pid) => ({ id: pid })) } };
    if (id) await prisma.journalArticle.update({ where: { id }, data });
    else createdId = (await prisma.journalArticle.create({ data: { ...data, products: { connect: productIds.map((pid) => ({ id: pid })) } } })).id;
    await audit(user.id, id ? "article.update" : "article.create", "JournalArticle", id ?? createdId);
    revalidatePath("/journal"); revalidatePath(`/journal/${d.slug}`); revalidatePath("/admin/content");
    return { ok: true, message: "Article saved" };
  });
  if (createdId && res?.ok) return { ...res, redirectTo: `/admin/content/articles/${createdId}` };
  return res;
}

export async function deleteArticle(id: string) {
  await act("content.edit", async (user) => {
    await prisma.journalArticle.delete({ where: { id } });
    await audit(user.id, "article.delete", "JournalArticle", id);
    revalidatePath("/journal"); revalidatePath("/admin/content");
  });
  redirect("/admin/content");
}

export async function saveBlock(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("content.edit", async (user) => {
    const title = str(fd, "title", 200);
    if (!title) return { ok: false, error: "Title is required" };
    const href = str(fd, "ctaHref", 300);
    if (href && !href.startsWith("/") && !href.startsWith("https://")) return { ok: false, error: "Link must be a site path (/…) or https URL" };
    const img = fileOf(fd, "imageFile");
    const image = img ? (await saveUpload(img, "image", "content")).url : str(fd, "image", 500);
    await prisma.contentBlock.update({ where: { id }, data: { title, subtitle: str(fd, "subtitle", 300), body: str(fd, "body", 2000), image, ctaLabel: str(fd, "ctaLabel", 60), ctaHref: href, active: bool(fd, "active"), sortOrder: num(fd, "sortOrder") ?? 0 } });
    await audit(user.id, "content.block", "ContentBlock", id);
    revalidatePath("/"); revalidatePath("/admin/content");
    return { ok: true, message: "Block saved" };
  });
}

export async function saveFaq(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return act("content.edit", async (user) => {
    const question = str(fd, "question", 300); const answer = str(fd, "answer", 3000); const category = str(fd, "category", 60) ?? "General";
    if (!question || !answer) return { ok: false, error: "Question and answer are required" };
    const data = { question, answer, category, sortOrder: num(fd, "sortOrder") ?? 0, published: bool(fd, "published") };
    const row = id ? await prisma.faq.update({ where: { id }, data }) : await prisma.faq.create({ data });
    await audit(user.id, "content.faq", "Faq", row.id);
    revalidatePath("/faq"); revalidatePath("/admin/content");
    return { ok: true, message: "FAQ saved" };
  });
}

export async function deleteFaq(id: string) {
  await act("content.edit", async (user) => { await prisma.faq.delete({ where: { id } }); await audit(user.id, "content.faq.delete", "Faq", id); revalidatePath("/faq"); revalidatePath("/admin/content"); });
}

export async function savePolicy(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("content.edit", async (user) => {
    const body = str(fd, "body", 60000); const title = str(fd, "title", 200);
    if (!body || !title) return { ok: false, error: "Title and body are required" };
    // Only a Super Admin may clear the legal-review flag, and must type an explicit confirmation.
    let requiresLegalReview = true;
    if (!bool(fd, "requiresLegalReview")) {
      if (user.role !== "SUPER_ADMIN") return { ok: false, error: "Only a Super Admin can mark a policy as legally reviewed" };
      if (str(fd, "legalConfirm", 40) !== "REVIEWED BY COUNSEL") return { ok: false, error: 'Type "REVIEWED BY COUNSEL" to confirm professional legal review' };
      requiresLegalReview = false;
    }
    const p = await prisma.policyPage.update({ where: { id }, data: { title, body, requiresLegalReview } });
    await audit(user.id, "content.policy", "PolicyPage", id, { requiresLegalReview });
    revalidatePath(`/policies/${p.slug}`); revalidatePath("/admin/content");
    return { ok: true, message: "Policy saved" };
  });
}

export async function saveSettings(key: "pricing" | "contact" | "announcement" | "footerNote", _: FormState, fd: FormData): Promise<FormState> {
  return act("settings.edit", async (user) => {
    let value: unknown;
    if (key === "pricing") {
      const rate = num(fd, "taxRatePercent"); const threshold = num(fd, "freeShippingThreshold"); const std = num(fd, "standardShipping"); const exp = num(fd, "expressShipping");
      if ([rate, threshold, std, exp].some((v) => v == null || v < 0) || rate! > 40) return { ok: false, error: "All pricing values are required and must be valid" };
      value = { pricesIncludeTax: bool(fd, "pricesIncludeTax"), taxRatePercent: rate, taxLabel: str(fd, "taxLabel", 20) ?? "GST", storeCollectionEnabled: bool(fd, "storeCollectionEnabled"), freeShippingThresholdMinor: Math.round(threshold! * 100), standardShippingMinor: Math.round(std! * 100), expressShippingMinor: Math.round(exp! * 100) };
    } else if (key === "contact") {
      value = { email: str(fd, "email", 160) ?? "", phone: str(fd, "phone", 40) ?? "", whatsapp: str(fd, "whatsapp", 40) ?? "", address: str(fd, "address", 400) ?? "", hours: str(fd, "hours", 120) ?? "", grievanceOfficer: str(fd, "grievanceOfficer", 200) ?? "" };
    } else if (key === "announcement") value = { enabled: bool(fd, "enabled"), text: str(fd, "text", 200) ?? "" };
    else value = str(fd, "text", 400) ?? "";
    await prisma.siteSetting.upsert({ where: { key }, create: { key, value: value as never }, update: { value: value as never } });
    await audit(user.id, `settings.${key}`, "SiteSetting", key);
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved" };
  });
}

export async function saveCurrency(code: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("settings.edit", async (user) => {
    const rate = num(fd, "rateFromINR");
    if (!rate || rate <= 0) return { ok: false, error: "Rate must be positive" };
    if (code === "INR" && !bool(fd, "enabled")) return { ok: false, error: "INR is the base currency and cannot be disabled" };
    await prisma.currency.update({ where: { code }, data: { rateFromINR: code === "INR" ? 1 : rate, enabled: bool(fd, "enabled") } });
    await audit(user.id, "settings.currency", "Currency", code, { rate });
    revalidatePath("/", "layout");
    return { ok: true, message: `${code} saved` };
  });
}

export async function saveCountry(code: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("settings.edit", async (user) => {
    const checkout = bool(fd, "checkoutEnabled");
    if (checkout && code !== "IN" && str(fd, "confirmIntl", 20) !== "CONFIRMED") return { ok: false, error: 'International checkout needs tax, duties, shipping and legal readiness. Type "CONFIRMED" to enable.' };
    await prisma.country.update({ where: { code }, data: { checkoutEnabled: checkout, shippingEnabled: bool(fd, "shippingEnabled"), taxRatePercent: num(fd, "taxRatePercent") ?? 0, taxLabel: str(fd, "taxLabel", 20) ?? "Tax", dutiesNote: str(fd, "dutiesNote", 400), exportDocsNote: str(fd, "exportDocsNote", 400) } });
    await audit(user.id, "settings.country", "Country", code, { checkout });
    revalidatePath("/admin/settings");
    return { ok: true, message: `${code} saved` };
  });
}

const STAFF_ROLES: Role[] = ["SUPER_ADMIN", "PRODUCT_MANAGER", "INVENTORY_MANAGER", "ORDER_MANAGER", "CONCIERGE", "TRADE_MANAGER", "CONTENT_MANAGER", "FINANCE_VIEWER", "CUSTOMER"];

export async function inviteStaff(_: FormState, fd: FormData): Promise<FormState> {
  return act("users.manage", async (user) => {
    const email = str(fd, "email", 160)?.toLowerCase(); const name = str(fd, "name", 120); const role = str(fd, "role", 30) as Role;
    if (!email || !/^\S+@\S+\.\S+$/.test(email) || !name || !STAFF_ROLES.includes(role) || role === "CUSTOMER") return { ok: false, error: "Name, valid email and a staff role are required" };
    if (await prisma.user.findUnique({ where: { email } })) return { ok: false, error: "A user with that email exists — change their role below instead" };
    const u = await prisma.user.create({ data: { email, name, role, passwordHash: await hashPassword(randomToken(24)) } });
    const token = randomToken();
    await prisma.passwordResetToken.create({ data: { id: sha256(token), userId: u.id, expiresAt: new Date(Date.now() + 48 * 3600e3) } });
    await sendEmail(email, "You have been invited to VEYRA admin", `Set your password within 48 hours: ${env.appUrl}/account/reset-password?token=${token}\nThen sign in at ${env.appUrl}/admin/login`);
    await audit(user.id, "user.invite", "User", u.id, { role });
    revalidatePath("/admin/users");
    return { ok: true, message: "Invitation sent (development: see Admin › Messages for the set-up link)" };
  });
}

export async function updateUserRole(userId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("users.manage", async (user) => {
    const role = str(fd, "role", 30) as Role; const isActive = bool(fd, "isActive");
    if (!STAFF_ROLES.includes(role)) return { ok: false, error: "Invalid role" };
    if (userId === user.id && (role !== user.role || !isActive)) return { ok: false, error: "You cannot change your own role or deactivate yourself" };
    if (role !== "SUPER_ADMIN" || !isActive) {
      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (target?.role === "SUPER_ADMIN" && (await prisma.user.count({ where: { role: "SUPER_ADMIN", isActive: true } })) <= 1) return { ok: false, error: "At least one active Super Admin is required" };
    }
    await prisma.user.update({ where: { id: userId }, data: { role, isActive } });
    if (!isActive) await prisma.session.deleteMany({ where: { userId } });
    await audit(user.id, "user.role", "User", userId, { role, isActive });
    revalidatePath("/admin/users");
    return { ok: true, message: "User updated" };
  });
}

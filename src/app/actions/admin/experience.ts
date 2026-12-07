"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { act, bool, fileOf, num, str } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { saveUpload } from "@/lib/storage";
import { notifyCustomer } from "@/lib/notify";
import { recordExperience } from "@/lib/experience";
import { runRetentionJobs } from "@/lib/retention";
import type { FormState } from "@/lib/validation";

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const questionsSchema = z.array(z.object({ q: z.string().min(3), options: z.array(z.string().min(1)).min(2).max(6), answer: z.number().int().min(0), explain: z.string().min(3) }).refine((x) => x.answer < x.options.length, "answer index out of range")).min(1).max(10);

// ── Academy & gamification ────────────────────────────────────────────────

export async function saveLesson(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return act("experience.edit", async (user) => {
    const title = str(fd, "title", 160); const summary = str(fd, "summary", 300); const body = str(fd, "body", 20000);
    if (!title || !summary || !body) return { ok: false, error: "Title, summary and body are required" };
    let questions: unknown;
    try { questions = JSON.parse(String(fd.get("questions") ?? "[]")); } catch { return { ok: false, error: "Questions must be valid JSON" }; }
    const q = questionsSchema.safeParse(questions);
    if (!q.success) return { ok: false, error: `Questions: ${q.error.issues[0]?.message}` };
    const data = { title, summary, body, questions: q.data, slug: str(fd, "slug", 80) ? slugify(str(fd, "slug", 80)!) : slugify(title), gemstoneSlug: str(fd, "gemstoneSlug", 40), level: str(fd, "level", 20) ?? "FOUNDATION", xp: num(fd, "xp") ?? 20, minutes: num(fd, "minutes") ?? 5, published: bool(fd, "published") };
    const row = id ? await prisma.lesson.update({ where: { id }, data }) : await prisma.lesson.create({ data });
    await audit(user.id, id ? "lesson.update" : "lesson.create", "Lesson", row.id);
    revalidatePath("/admin/experience"); revalidatePath("/academy");
    return { ok: true, message: "Lesson saved" };
  });
}

export async function saveChallenge(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("experience.edit", async (user) => {
    await prisma.challenge.update({ where: { id }, data: { title: str(fd, "title", 120) ?? undefined, description: str(fd, "description", 400) ?? undefined, target: Math.max(1, num(fd, "target") ?? 1), xp: Math.max(0, num(fd, "xp") ?? 0), active: bool(fd, "active") } });
    await audit(user.id, "challenge.update", "Challenge", id);
    revalidatePath("/admin/experience");
    return { ok: true, message: "Challenge saved" };
  });
}

export async function saveAchievement(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("experience.edit", async (user) => {
    let rule: unknown;
    try { rule = JSON.parse(String(fd.get("rule") ?? "{}")); } catch { return { ok: false, error: "Rule must be valid JSON" }; }
    const r = z.object({ type: z.enum(["LESSONS_COMPLETED", "GEMS_DISCOVERED", "CHALLENGES_COMPLETED", "DESIGNS_SAVED", "BOARDS_CREATED", "EVENTS_ATTENDED", "DELIVERED_ORDERS", "MEMBERSHIP_TIER"]), count: z.number().int().min(1).optional(), gemstone: z.string().optional(), tier: z.string().optional() }).safeParse(rule);
    if (!r.success) return { ok: false, error: "Rule type or fields are invalid" };
    await prisma.achievement.update({ where: { id }, data: { name: str(fd, "name", 80) ?? undefined, description: str(fd, "description", 300) ?? undefined, xp: Math.max(0, num(fd, "xp") ?? 0), active: bool(fd, "active"), rule: r.data } });
    await audit(user.id, "achievement.update", "Achievement", id);
    revalidatePath("/admin/experience");
    return { ok: true, message: "Achievement saved" };
  });
}

// ── Membership, invitations, retention ────────────────────────────────────

export async function saveTier(code: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("members.manage", async (user) => {
    await prisma.membershipTier.update({ where: { code }, data: { name: str(fd, "name", 40) ?? undefined, tagline: str(fd, "tagline", 200) ?? undefined, benefits: String(fd.get("benefits") ?? "").split("\n").map((b) => b.trim()).filter(Boolean).slice(0, 12), minSpend: num(fd, "minSpend"), minXp: num(fd, "minXp"), invitationOnly: bool(fd, "invitationOnly") } });
    await audit(user.id, "tier.update", "MembershipTier", code);
    revalidatePath("/admin/members");
    return { ok: true, message: "Tier saved" };
  });
}

export async function assignTier(_: FormState, fd: FormData): Promise<FormState> {
  return act("members.manage", async (user) => {
    const email = str(fd, "email", 200)?.toLowerCase(); const tierCode = str(fd, "tierCode", 20);
    const u = email ? await prisma.user.findUnique({ where: { email } }) : null;
    if (!u || u.role !== "CUSTOMER") return { ok: false, error: "No customer with that email" };
    const tier = tierCode ? await prisma.membershipTier.findUnique({ where: { code: tierCode } }) : null;
    if (!tier) return { ok: false, error: "Choose a tier" };
    const advisorName = str(fd, "advisorName", 80);
    await prisma.membership.upsert({ where: { userId: u.id }, create: { userId: u.id, tierCode: tier.code, source: "INVITED", advisorName }, update: { tierCode: tier.code, source: "INVITED", advisorName } });
    await notifyCustomer(u.id, `Welcome to ${tier.name}`, tier.tagline, "/account/membership");
    await audit(user.id, "membership.assign", "User", u.id, { tier: tier.code });
    revalidatePath("/admin/members");
    return { ok: true, message: `${u.name} is now ${tier.name}` };
  });
}

export async function sendInvitation(_: FormState, fd: FormData): Promise<FormState> {
  return act("members.manage", async (user) => {
    const email = str(fd, "email", 200)?.toLowerCase();
    const u = email ? await prisma.user.findUnique({ where: { email } }) : null;
    if (!u) return { ok: false, error: "No client with that email" };
    const title = str(fd, "title", 140); const message = str(fd, "message", 1000);
    if (!title || !message) return { ok: false, error: "Title and message are required" };
    const eventId = str(fd, "eventId", 40);
    await prisma.invitation.create({ data: { userId: u.id, eventId, title, message, createdById: user.id } });
    await notifyCustomer(u.id, title, message, "/account/life");
    await audit(user.id, "invitation.send", "User", u.id);
    revalidatePath("/admin/members");
    return { ok: true, message: "Invitation sent" };
  });
}

export async function runRetention(): Promise<FormState> {
  return act("members.manage", async (user) => {
    const r = await runRetentionJobs();
    await audit(user.id, "retention.run", "System", null, r);
    return { ok: true, message: `${r.reminders} occasion reminders and ${r.alerts} product alerts sent` };
  });
}

// ── Events ─────────────────────────────────────────────────────────────────

export async function saveEvent(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return act("members.manage", async (user) => {
    const title = str(fd, "title", 160); const startsAt = str(fd, "startsAt", 40);
    if (!title || !startsAt || isNaN(Date.parse(startsAt))) return { ok: false, error: "Title and a valid start date are required" };
    const data = { title, slug: id ? undefined : `${slugify(title)}-${Date.now().toString(36)}`, kind: str(fd, "kind", 40) ?? "LIVE_SESSION", summary: str(fd, "summary", 300) ?? "", description: str(fd, "description", 4000) ?? "", startsAt: new Date(startsAt), location: str(fd, "location", 120), capacity: num(fd, "capacity"), minTier: str(fd, "minTier", 20), inviteOnly: bool(fd, "inviteOnly"), published: bool(fd, "published") };
    const row = id ? await prisma.houseEvent.update({ where: { id }, data: { ...data, slug: undefined } }) : await prisma.houseEvent.create({ data: { ...data, slug: data.slug! } });
    await audit(user.id, id ? "event.update" : "event.create", "HouseEvent", row.id);
    revalidatePath("/admin/events"); revalidatePath("/events");
    return { ok: true, message: "Event saved" };
  });
}

/** Attendance is recorded by staff after the event; only then is experience awarded. */
export async function markAttended(registrationId: string): Promise<FormState> {
  return act("members.manage", async (user) => {
    const r = await prisma.eventRegistration.update({ where: { id: registrationId }, data: { status: "ATTENDED" } });
    await recordExperience(r.userId, "EVENT_ATTENDED", r.eventId);
    await audit(user.id, "event.attended", "EventRegistration", r.id);
    revalidatePath("/admin/events");
    return { ok: true, message: "Attendance recorded" };
  });
}

// ── Exhibitions & stories ─────────────────────────────────────────────────

export async function saveExhibition(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return act("experience.edit", async (user) => {
    const title = str(fd, "title", 160); const intro = str(fd, "intro", 2000);
    if (!title || !intro) return { ok: false, error: "Title and introduction are required" };
    const data = { title, intro, subtitle: str(fd, "subtitle", 200), theme: str(fd, "theme", 20) ?? "GALLERY", published: bool(fd, "published"), isDemo: bool(fd, "isDemo") };
    const row = id ? await prisma.exhibition.update({ where: { id }, data }) : await prisma.exhibition.create({ data: { ...data, slug: `${slugify(title)}-${Date.now().toString(36)}` } });
    await audit(user.id, id ? "exhibition.update" : "exhibition.create", "Exhibition", row.id);
    revalidatePath("/admin/exhibitions"); revalidatePath("/exhibitions");
    return { ok: true, message: "Exhibition saved" };
  });
}

export async function addExhibitionItem(exhibitionId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("experience.edit", async () => {
    const sku = str(fd, "sku", 40);
    const p = sku ? await prisma.product.findUnique({ where: { sku } }) : null;
    if (!p) return { ok: false, error: "No product with that SKU" };
    const n = await prisma.exhibitionItem.count({ where: { exhibitionId } });
    await prisma.exhibitionItem.create({ data: { exhibitionId, productId: p.id, title: str(fd, "title", 160) ?? p.name, body: str(fd, "body", 1000) ?? "", sortOrder: n } });
    revalidatePath("/admin/exhibitions");
    return { ok: true, message: "Added" };
  });
}

export async function saveStory(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return act("experience.edit", async (user) => {
    const title = str(fd, "title", 160); const body = str(fd, "body", 5000); const customerName = str(fd, "customerName", 80);
    if (!title || !body || !customerName) return { ok: false, error: "Title, story and the credited name are required" };
    const consentRecorded = bool(fd, "consentRecorded");
    const published = bool(fd, "published");
    if (published && !consentRecorded) return { ok: false, error: "A story can only be published once the client's written consent is recorded" };
    const data = { title, body, customerName, consentRecorded, published };
    const row = id ? await prisma.customerStory.update({ where: { id }, data }) : await prisma.customerStory.create({ data });
    await audit(user.id, id ? "story.update" : "story.create", "CustomerStory", row.id, { consentRecorded, published });
    revalidatePath("/admin/exhibitions"); revalidatePath("/stories");
    return { ok: true, message: "Story saved" };
  });
}

// ── Media & 3D assets ─────────────────────────────────────────────────────

export async function addProductMedia(_: FormState, fd: FormData): Promise<FormState> {
  return act("products.edit", async (user) => {
    const sku = str(fd, "sku", 40);
    const p = sku ? await prisma.product.findUnique({ where: { sku } }) : null;
    if (!p) return { ok: false, error: "No product with that SKU" };
    const type = (str(fd, "type", 20) ?? "IMAGE") as "IMAGE" | "VIDEO" | "MODEL_3D" | "VIEW_360";
    if (!["IMAGE", "VIDEO", "MODEL_3D", "VIEW_360"].includes(type)) return { ok: false, error: "Invalid media type" };
    const file = fileOf(fd, "file");
    const url = file ? (await saveUpload(file, type === "MODEL_3D" ? "model" : type === "VIDEO" ? "media" : "image", "products")).url : str(fd, "url", 500);
    if (!url || !(url.startsWith("/") || url.startsWith("https://"))) return { ok: false, error: "Upload a file or give a site-relative or https URL" };
    const alt = str(fd, "alt", 200) ?? p.name;
    const n = await prisma.productMedia.count({ where: { productId: p.id } });
    await prisma.productMedia.create({ data: { productId: p.id, type, url, alt, label: str(fd, "label", 80), captureType: str(fd, "captureType", 20), illustrative: bool(fd, "illustrative"), sortOrder: n } });
    await audit(user.id, "media.add", "Product", p.id, { type });
    revalidatePath("/admin/media");
    return { ok: true, message: "Media added" };
  });
}

export async function toggleIllustrative(mediaId: string): Promise<FormState> {
  return act("products.edit", async (user) => {
    const m = await prisma.productMedia.findUnique({ where: { id: mediaId } });
    if (!m) return { ok: false, error: "Not found" };
    await prisma.productMedia.update({ where: { id: mediaId }, data: { illustrative: !m.illustrative } });
    await audit(user.id, "media.illustrative", "ProductMedia", mediaId, { illustrative: !m.illustrative });
    revalidatePath("/admin/media");
    return { ok: true, message: "Updated" };
  });
}

export async function addInspectionMedia(_: FormState, fd: FormData): Promise<FormState> {
  return act("orders.edit", async (user) => {
    const number = str(fd, "orderNumber", 40); const sku = str(fd, "sku", 40);
    const item = number && sku ? await prisma.orderItem.findFirst({ where: { order: { number }, sku } }) : null;
    if (!item) return { ok: false, error: "No matching order item (check order number and SKU)" };
    const file = fileOf(fd, "file");
    if (!file) return { ok: false, error: "Choose a photo or video" };
    const up = await saveUpload(file, "media", "inspection");
    await prisma.inspectionMedia.create({ data: { orderItemId: item.id, url: up.url, type: up.mime.startsWith("video") ? "VIDEO" : "IMAGE", note: str(fd, "note", 300), createdById: user.id } });
    await audit(user.id, "inspection.add", "OrderItem", item.id);
    revalidatePath("/admin/media");
    return { ok: true, message: "Inspection media attached — the client sees it under Documents & service" };
  });
}

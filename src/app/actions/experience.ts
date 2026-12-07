"use server";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentUser, requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { nextRef } from "@/lib/refs";
import { logActivity } from "@/lib/audit";
import { notifyStaff } from "@/lib/notify";
import { recordExperience } from "@/lib/experience";
import { gemBySlug } from "@/lib/gem-science";
import { describe, estimateMinor, validateDesign, type Design } from "@/lib/atelier";
import { fromMinor } from "@/lib/money";

type R<T = object> = ({ ok: true } & T) | { ok: false; error: string };

async function bumpChallenge(userId: string, kind: string, value: number) {
  const challenges = await prisma.challenge.findMany({ where: { kind, active: true } });
  for (const c of challenges) {
    const progress = Math.min(value, c.target);
    const existing = await prisma.challengeProgress.findUnique({ where: { userId_challengeId: { userId, challengeId: c.id } } });
    if (existing?.completedAt) continue;
    const done = progress >= c.target;
    await prisma.challengeProgress.upsert({
      where: { userId_challengeId: { userId, challengeId: c.id } },
      create: { userId, challengeId: c.id, progress, completedAt: done ? new Date() : null },
      update: { progress, completedAt: done ? new Date() : null },
    });
    if (done) await recordExperience(userId, "CHALLENGE_COMPLETED", c.slug, { xp: c.xp });
  }
}

/** Inspecting a gem in the Universe adds it to the visitor's digital Discovery Passport (signed-in only). */
export async function discoverGem(slug: string): Promise<R<{ signedIn: boolean; isNew: boolean; total: number }>> {
  if (!gemBySlug(slug)) return { ok: false, error: "Unknown gemstone" };
  const user = await getCurrentUser();
  if (!user) return { ok: true, signedIn: false, isNew: false, total: 0 };
  let isNew = false;
  try { await prisma.discoveredGem.create({ data: { userId: user.id, gemSlug: slug } }); isNew = true; } catch { /* already discovered */ }
  if (isNew) await recordExperience(user.id, "GEM_DISCOVERED", slug);
  const total = await prisma.discoveredGem.count({ where: { userId: user.id } });
  if (isNew) await bumpChallenge(user.id, "DISCOVER", total);
  return { ok: true, signedIn: true, isNew, total };
}

/** Academy quiz. Scored on the server against the stored answers; 2 of 3 (≥ 66%) completes the lesson. */
export async function submitLesson(slug: string, answers: number[]): Promise<R<{ score: number; passed: boolean; signedIn: boolean; correct: boolean[]; explain: string[] }>> {
  const lesson = await prisma.lesson.findUnique({ where: { slug } });
  if (!lesson || !lesson.published) return { ok: false, error: "Lesson not found" };
  const qs = lesson.questions as { answer: number; explain: string }[];
  const explain = qs.map((q) => q.explain);
  if (!Array.isArray(answers) || answers.length !== qs.length) return { ok: false, error: "Answer every question" };
  const correct = qs.map((q, i) => q.answer === answers[i]);
  const score = Math.round((correct.filter(Boolean).length / qs.length) * 100);
  const passed = score >= 66;
  const user = await getCurrentUser();
  if (!user) return { ok: true, score, passed, signedIn: false, correct, explain };
  const prev = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } } });
  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    create: { userId: user.id, lessonId: lesson.id, score, completedAt: passed ? new Date() : null },
    update: { score: Math.max(score, prev?.score ?? 0), attempts: { increment: 1 }, completedAt: prev?.completedAt ?? (passed ? new Date() : null) },
  });
  if (passed) {
    await recordExperience(user.id, "LESSON_COMPLETED", lesson.slug, { xp: lesson.xp });
    const n = await prisma.lessonProgress.count({ where: { userId: user.id, completedAt: { not: null } } });
    await bumpChallenge(user.id, "LESSONS", n);
  }
  revalidatePath("/academy");
  return { ok: true, score, passed, signedIn: true, correct, explain };
}

/** Identify the Gemstone: the answer is checked on the server; each correctly identified species counts once. */
export async function checkIdentify(roundGem: string, guess: string): Promise<R<{ correct: boolean; answer: string; signedIn: boolean; progress: number }>> {
  const g = gemBySlug(roundGem);
  if (!g || !gemBySlug(guess)) return { ok: false, error: "Unknown gemstone" };
  const correct = roundGem === guess;
  const user = await getCurrentUser();
  if (!user) return { ok: true, correct, answer: g.name, signedIn: false, progress: 0 };
  if (correct) await recordExperience(user.id, "IDENTIFIED", roundGem, { xp: 2 });
  const progress = await prisma.experienceEvent.count({ where: { userId: user.id, type: "IDENTIFIED" } });
  if (correct) await bumpChallenge(user.id, "IDENTIFY", progress);
  return { ok: true, correct, answer: g.name, signedIn: true, progress };
}

// ── Atelier ────────────────────────────────────────────────────────────────

export async function saveDesign(input: Partial<Design>, name: string, rootId?: string | null): Promise<R<{ id: string; version: number }>> {
  const user = await requireUser("/atelier");
  if (!rateLimit(`design:${user.id}`, 30, 60 * 60_000).ok) return { ok: false, error: "Too many saves. Please try again later." };
  const v = validateDesign(input);
  if (!v.ok) return v;
  let version = 1;
  let root: string | null = null;
  if (rootId) {
    const r = await prisma.savedDesign.findFirst({ where: { id: rootId, userId: user.id } });
    if (r) { root = r.rootId ?? r.id; version = (await prisma.savedDesign.count({ where: { OR: [{ id: root }, { rootId: root }] } })) + 1; }
  }
  const d = await prisma.savedDesign.create({ data: { userId: user.id, rootId: root, version, name: (name || "My design").slice(0, 80), category: v.design.category, selection: v.design, estimateMinor: estimateMinor(v.design) } });
  await recordExperience(user.id, "DESIGN_SAVED", d.id);
  revalidatePath("/account/designs");
  return { ok: true, id: d.id, version };
}

export async function requestDesignQuote(designId: string, note: string): Promise<R<{ ref: string }>> {
  const user = await requireUser("/account/designs");
  if (!rateLimit(`designquote:${user.id}:${await clientIp()}`, 5, 60 * 60_000).ok) return { ok: false, error: "Too many requests. Please try again later." };
  const d = await prisma.savedDesign.findFirst({ where: { id: designId, userId: user.id } });
  if (!d) return { ok: false, error: "Design not found" };
  if (d.bespokeProjectId) return { ok: false, error: "A quotation has already been requested for this version" };
  const v = validateDesign(d.selection as Partial<Design>);
  if (!v.ok) return v;
  const ref = await nextRef("BSP");
  const est = d.estimateMinor ? fromMinor(d.estimateMinor) : undefined;
  const p = await prisma.bespokeProject.create({ data: {
    ref, userId: user.id, name: user.name, email: user.email, phone: user.phone, category: v.design.category, metal: v.design.metal, gemstone: v.design.stone,
    budgetMin: est, inspiration: `Atelier 3D design "${d.name}" v${d.version}: ${describe(v.design)}.${note ? `\n\nClient note: ${note.slice(0, 1500)}` : ""}\n\nIndicative guide shown to client: ${est ? `INR ${est}` : "n/a"} (not a quotation).`,
  } });
  await prisma.savedDesign.update({ where: { id: d.id }, data: { status: "ENQUIRED", bespokeProjectId: p.id } });
  await logActivity("BESPOKE", p.id, "Created from an Atelier 3D design", user.id, "SYSTEM");
  await notifyStaff(`New Atelier design quotation request ${ref}`, `${user.name} — ${describe(v.design)}`);
  revalidatePath("/account/designs");
  return { ok: true, ref };
}

// ── Style boards ───────────────────────────────────────────────────────────

export async function createBoard(name: string, productId?: string): Promise<R<{ id: string }>> {
  const user = await requireUser("/account/boards");
  const n = z.string().trim().min(1).max(80).safeParse(name);
  if (!n.success) return { ok: false, error: "Give the board a name" };
  if ((await prisma.styleBoard.count({ where: { userId: user.id } })) >= 30) return { ok: false, error: "You have reached the board limit" };
  const b = await prisma.styleBoard.create({ data: { userId: user.id, name: n.data, shareToken: randomBytes(12).toString("base64url"), items: productId ? { create: { productId } } : undefined } });
  await recordExperience(user.id, "BOARD_CREATED", b.id);
  revalidatePath("/account/boards");
  return { ok: true, id: b.id };
}

export async function addToBoard(boardId: string, productId: string): Promise<R> {
  const user = await requireUser("/account/boards");
  const b = await prisma.styleBoard.findFirst({ where: { id: boardId, userId: user.id } });
  if (!b) return { ok: false, error: "Board not found" };
  await prisma.styleBoardItem.upsert({ where: { boardId_productId: { boardId, productId } }, create: { boardId, productId }, update: {} });
  revalidatePath("/account/boards");
  return { ok: true };
}

export async function removeFromBoard(boardId: string, productId: string): Promise<R> {
  const user = await requireUser("/account/boards");
  await prisma.styleBoardItem.deleteMany({ where: { boardId, productId, board: { userId: user.id } } });
  revalidatePath("/account/boards");
  return { ok: true };
}

export async function setBoardPublic(boardId: string, isPublic: boolean): Promise<R> {
  const user = await requireUser("/account/boards");
  await prisma.styleBoard.updateMany({ where: { id: boardId, userId: user.id }, data: { isPublic } });
  revalidatePath("/account/boards");
  return { ok: true };
}

export async function deleteBoard(boardId: string): Promise<R> {
  const user = await requireUser("/account/boards");
  await prisma.styleBoard.deleteMany({ where: { id: boardId, userId: user.id } });
  revalidatePath("/account/boards");
  return { ok: true };
}

// ── Retention: occasions, saved searches, alerts, articles, heirlooms, preferences ──

const occasionSchema = z.object({ label: z.string().trim().min(1).max(80), kind: z.enum(["ANNIVERSARY", "BIRTHDAY", "WEDDING", "OTHER"]), month: z.coerce.number().int().min(1).max(12), day: z.coerce.number().int().min(1).max(31), remindDaysBefore: z.coerce.number().int().min(1).max(60).default(14) });

export async function addOccasion(input: z.input<typeof occasionSchema>): Promise<R> {
  const user = await requireUser("/account/occasions");
  const p = occasionSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the details" };
  await prisma.occasion.create({ data: { ...p.data, userId: user.id } });
  revalidatePath("/account/occasions");
  return { ok: true };
}

export async function deleteOccasion(id: string): Promise<R> {
  const user = await requireUser("/account/occasions");
  await prisma.occasion.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/account/occasions");
  return { ok: true };
}

export async function saveSearch(label: string, path: string, notify: boolean): Promise<R> {
  const user = await requireUser("/account/searches");
  if (!path.startsWith("/") || path.startsWith("//") || path.length > 500) return { ok: false, error: "Invalid search" };
  if ((await prisma.savedSearch.count({ where: { userId: user.id } })) >= 50) return { ok: false, error: "You have reached the saved-search limit" };
  await prisma.savedSearch.create({ data: { userId: user.id, label: label.trim().slice(0, 80) || path, path, notify } });
  revalidatePath("/account/searches");
  return { ok: true };
}

export async function deleteSearch(id: string): Promise<R> {
  const user = await requireUser("/account/searches");
  await prisma.savedSearch.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/account/searches");
  return { ok: true };
}

export async function toggleAlert(productId: string, kind: "BACK_IN_STOCK" | "PRICE_CHANGE"): Promise<R<{ active: boolean }>> {
  const user = await requireUser();
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { price: true } });
  if (!product) return { ok: false, error: "Product not found" };
  const existing = await prisma.productAlert.findUnique({ where: { userId_productId_kind: { userId: user.id, productId, kind } } });
  if (existing) { await prisma.productAlert.delete({ where: { id: existing.id } }); revalidatePath("/account/alerts"); return { ok: true, active: false }; }
  await prisma.productAlert.create({ data: { userId: user.id, productId, kind, priceAtSave: product.price } });
  revalidatePath("/account/alerts");
  return { ok: true, active: true };
}

export async function toggleSavedArticle(articleId: string): Promise<R<{ saved: boolean }>> {
  const user = await requireUser("/journal");
  const existing = await prisma.savedArticle.findUnique({ where: { userId_articleId: { userId: user.id, articleId } } });
  if (existing) { await prisma.savedArticle.delete({ where: { id: existing.id } }); return { ok: true, saved: false }; }
  await prisma.savedArticle.create({ data: { userId: user.id, articleId } });
  return { ok: true, saved: true };
}

const heirloomSchema = z.object({ title: z.string().trim().min(1).max(120), description: z.string().trim().min(1).max(2000), provenance: z.string().trim().max(1000).optional() });

export async function addHeirloom(input: z.input<typeof heirloomSchema>): Promise<R> {
  const user = await requireUser("/account/heirlooms");
  const p = heirloomSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Add a title and description" };
  await prisma.heirloomItem.create({ data: { ...p.data, userId: user.id } });
  revalidatePath("/account/heirlooms");
  return { ok: true };
}

export async function deleteHeirloom(id: string): Promise<R> {
  const user = await requireUser("/account/heirlooms");
  await prisma.heirloomItem.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/account/heirlooms");
  return { ok: true };
}

const prefsSchema = z.object({
  marketingConsent: z.boolean(), analyticsConsent: z.boolean(), occasionReminders: z.boolean(), alertEmails: z.boolean(),
  gemstones: z.array(z.string().max(40)).max(15), metals: z.array(z.string().max(40)).max(4), styles: z.array(z.string().max(40)).max(10),
});

export async function updatePreferences(input: z.input<typeof prefsSchema>): Promise<R> {
  const user = await requireUser("/account/preferences");
  const p = prefsSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Check your preferences" };
  const { marketingConsent, analyticsConsent, ...preferences } = p.data;
  await prisma.customerProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, marketingConsent, analyticsConsent, preferences }, update: { marketingConsent, analyticsConsent, preferences } });
  if (preferences.gemstones.length || preferences.styles.length) await recordExperience(user.id, "PROFILE_COMPLETED", "style");
  revalidatePath("/account/preferences");
  return { ok: true };
}

// ── Events & invitations ───────────────────────────────────────────────────

export async function registerForEvent(eventId: string): Promise<R> {
  const user = await requireUser("/events");
  const ev = await prisma.houseEvent.findFirst({ where: { id: eventId, published: true }, include: { _count: { select: { registrations: { where: { status: "REGISTERED" } } } } } });
  if (!ev) return { ok: false, error: "Event not found" };
  if (ev.startsAt < new Date()) return { ok: false, error: "This event has already taken place" };
  if (ev.inviteOnly) {
    const inv = await prisma.invitation.findFirst({ where: { userId: user.id, eventId, status: { in: ["SENT", "ACCEPTED"] } } });
    if (!inv) return { ok: false, error: "This event is by invitation only" };
  }
  if (ev.minTier) {
    const [m, tier] = await Promise.all([prisma.membership.findUnique({ where: { userId: user.id }, include: { tier: true } }), prisma.membershipTier.findUnique({ where: { code: ev.minTier } })]);
    if (tier && (m?.tier.sortOrder ?? 0) < tier.sortOrder && !ev.inviteOnly) return { ok: false, error: `This event is open to ${tier.name} members and above` };
  }
  if (ev.capacity && ev._count.registrations >= ev.capacity) return { ok: false, error: "This event is fully booked" };
  await prisma.eventRegistration.upsert({ where: { eventId_userId: { eventId, userId: user.id } }, create: { eventId, userId: user.id }, update: { status: "REGISTERED" } });
  revalidatePath("/events");
  return { ok: true };
}

export async function cancelRegistration(eventId: string): Promise<R> {
  const user = await requireUser("/events");
  await prisma.eventRegistration.updateMany({ where: { eventId, userId: user.id, status: "REGISTERED" }, data: { status: "CANCELLED" } });
  revalidatePath("/events");
  return { ok: true };
}

export async function respondInvitation(id: string, accept: boolean): Promise<R> {
  const user = await requireUser("/account/life");
  const inv = await prisma.invitation.findFirst({ where: { id, userId: user.id, status: "SENT" } });
  if (!inv) return { ok: false, error: "Invitation not found" };
  await prisma.invitation.update({ where: { id }, data: { status: accept ? "ACCEPTED" : "DECLINED", respondedAt: new Date() } });
  if (accept && inv.eventId) await prisma.eventRegistration.upsert({ where: { eventId_userId: { eventId: inv.eventId, userId: user.id } }, create: { eventId: inv.eventId, userId: user.id }, update: { status: "REGISTERED" } });
  revalidatePath("/account/life");
  return { ok: true };
}

// ── Referrals ──────────────────────────────────────────────────────────────

export async function ensureReferralCode(): Promise<R<{ code: string }>> {
  const user = await requireUser("/account/life");
  const existing = await prisma.referralCode.findUnique({ where: { userId: user.id } });
  if (existing) return { ok: true, code: existing.code };
  const code = `VEY-${randomBytes(4).toString("hex").toUpperCase()}`;
  await prisma.referralCode.create({ data: { userId: user.id, code } });
  revalidatePath("/account/life");
  return { ok: true, code };
}

/** Resale is offered as a future, enquiry-only service: this records interest for a piece the client owns. */
export async function resaleInterest(orderItemId: string): Promise<R<{ ref: string }>> {
  const user = await requireUser("/account/documents");
  const item = await prisma.orderItem.findFirst({ where: { id: orderItemId, order: { userId: user.id, status: "DELIVERED" } }, include: { order: { select: { number: true } } } });
  if (!item) return { ok: false, error: "That piece is not on your account" };
  const ref = await nextRef("SRV");
  await prisma.conciergeEnquiry.create({ data: { ref, type: "SERVICE", userId: user.id, name: user.name, email: user.email, productId: item.productId, message: `Resale interest — client registered interest in a future resale / buy-back service for ${item.name} (order ${item.order.number}). Resale is not yet offered; no valuation or offer has been made.` } });
  return { ok: true, ref };
}

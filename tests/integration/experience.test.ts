import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
let ip = "10.9.0.1";
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-forwarded-for": ip, "user-agent": "vitest" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));

import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { register } from "@/app/actions/auth";
import { addToCart } from "@/app/actions/cart";
import { discoverGem, ensureReferralCode, registerForEvent, requestDesignQuote, saveDesign, submitLesson } from "@/app/actions/experience";
import { evaluateMembership, recordExperience, totalXp } from "@/lib/experience";
import { DEFAULT_DESIGN } from "@/lib/atelier";
import { ACHIEVEMENTS, LESSONS, TIERS } from "../../prisma/data/experience";
import { makeProduct, resetDb } from "./helpers";

const PW = "Integration-Test-Pass-9!";
let ipN = 0;
const form = (o: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(o)) fd.append(k, v); return fd; };

async function customer(email = `c-${Date.now()}-${ipN}@example.test`) {
  const u = await prisma.user.create({ data: { email, name: "Client", role: "CUSTOMER", passwordHash: await hashPassword(PW) } });
  jar.clear();
  await createSession(u.id);
  return u;
}

beforeEach(async () => {
  await resetDb();
  jar.clear();
  ip = `10.9.${Math.floor(++ipN / 250)}.${ipN % 250}`;
  for (const [i, t] of TIERS.entries()) await prisma.membershipTier.create({ data: { ...t, sortOrder: i } });
  for (const [i, a] of ACHIEVEMENTS.entries()) await prisma.achievement.create({ data: { ...a, sortOrder: i } });
  const l = LESSONS[0];
  await prisma.lesson.create({ data: { slug: l.slug, title: l.title, summary: l.summary, body: l.body, questions: l.questions, gemstoneSlug: l.gemstoneSlug ?? null, xp: l.xp ?? 20 } });
});
afterAll(() => prisma.$disconnect());

describe("experience engine", () => {
  it("awards experience once per activity", async () => {
    const u = await customer();
    expect(await recordExperience(u.id, "GEM_DISCOVERED", "emerald")).toBe(true);
    expect(await recordExperience(u.id, "GEM_DISCOVERED", "emerald")).toBe(false);
    expect(await totalXp(u.id)).toBe(5);
  });

  it("discovering a gem twice counts once", async () => {
    await customer();
    const a = await discoverGem("ruby"); const b = await discoverGem("ruby");
    expect(a).toMatchObject({ ok: true }); expect(b).toMatchObject({ ok: true });
    expect(await prisma.discoveredGem.count()).toBe(1);
    expect(await prisma.experienceEvent.count({ where: { type: "GEM_DISCOVERED" } })).toBe(1);
  });

  it("a lesson is graded on the server and only a pass is recorded", async () => {
    const u = await customer();
    const lesson = LESSONS[0];
    const wrong = await submitLesson(lesson.slug, lesson.questions.map((q) => (q.answer + 1) % q.options.length));
    expect(wrong.ok && wrong.passed).toBe(false);
    expect(await prisma.lessonProgress.count({ where: { userId: u.id, completedAt: { not: null } } })).toBe(0);
    const right = await submitLesson(lesson.slug, lesson.questions.map((q) => q.answer));
    expect(right.ok && right.passed).toBe(true);
    expect(await prisma.lessonProgress.count({ where: { userId: u.id, completedAt: { not: null } } })).toBe(1);
  });

  it("everyone starts at Discover, Privé comes from experience, and nothing downgrades automatically", async () => {
    const u = await customer();
    await recordExperience(u.id, "PROFILE_COMPLETED", "style");
    expect((await prisma.membership.findUnique({ where: { userId: u.id } }))?.tierCode).toBe("DISCOVER");
    await recordExperience(u.id, "BULK", "a", { xp: 500 });
    expect((await prisma.membership.findUnique({ where: { userId: u.id } }))?.tierCode).toBe("PRIVE");
    expect(await prisma.customerAchievement.count({ where: { userId: u.id, achievement: { code: "PRIVATE_CLIENT" } } })).toBe(1);
    await prisma.experienceEvent.deleteMany({ where: { userId: u.id, type: "BULK" } });
    await evaluateMembership(u.id);
    expect((await prisma.membership.findUnique({ where: { userId: u.id } }))?.tierCode).toBe("PRIVE");
  });

  it("Maison is never reached automatically, and invited tiers are left alone", async () => {
    const u = await customer();
    await recordExperience(u.id, "BULK", "a", { xp: 100000 });
    expect((await prisma.membership.findUnique({ where: { userId: u.id } }))?.tierCode).toBe("PRIVE");
    await prisma.membership.update({ where: { userId: u.id }, data: { tierCode: "MAISON", source: "INVITED" } });
    await evaluateMembership(u.id);
    expect((await prisma.membership.findUnique({ where: { userId: u.id } }))?.tierCode).toBe("MAISON");
  });
});

describe("atelier designs", () => {
  it("saves versions, rejects impossible designs and turns a design into a bespoke enquiry", async () => {
    const u = await customer();
    const bad = await saveDesign({ ...DEFAULT_DESIGN, stone: "diamond", shape: "CABOCHON", setting: "BEZEL" }, "Bad");
    expect(bad.ok).toBe(false);
    const v1 = await saveDesign(DEFAULT_DESIGN, "My sapphire");
    expect(v1.ok).toBe(true);
    const v2 = await saveDesign({ ...DEFAULT_DESIGN, metal: "PT950" }, "My sapphire", v1.ok ? v1.id : null);
    expect(v2.ok && v2.version).toBe(2);
    const q = await requestDesignQuote(v2.ok ? v2.id : "", "For an anniversary");
    expect(q.ok).toBe(true);
    expect(await prisma.bespokeProject.count({ where: { userId: u.id } })).toBe(1);
    expect((await prisma.savedDesign.findFirst({ where: { version: 2 } }))?.status).toBe("ENQUIRED");
  });

  it("another client cannot request a quote on someone else's design", async () => {
    await customer("owner@example.test");
    const v = await saveDesign(DEFAULT_DESIGN, "Mine");
    await customer("other@example.test");
    const q = await requestDesignQuote(v.ok ? v.id : "", "");
    expect(q.ok).toBe(false);
  });
});

describe("referrals, events and early access", () => {
  it("a referral is credited to the referrer when the invitee registers", async () => {
    const referrer = await customer("referrer@example.test");
    const code = await ensureReferralCode();
    expect(code.ok && code.code).toMatch(/^VEY-[0-9A-F]{8}$/);
    jar.clear();
    const r = await register(null, form({ name: "Invitee", email: "invitee@example.test", password: PW, confirm: PW, terms: "on", ref: code.ok ? code.code : "" }));
    expect(r?.ok).not.toBe(false);
    expect(await prisma.referral.count()).toBe(1);
    expect(await prisma.experienceEvent.count({ where: { userId: referrer.id, type: "REFERRAL_REGISTERED" } })).toBe(1);
  });

  it("tier-restricted and invitation-only events are enforced", async () => {
    await customer();
    const prive = await prisma.houseEvent.create({ data: { slug: "p", title: "Privé", kind: "COLLECTION_PREVIEW", summary: "", description: "", startsAt: new Date(Date.now() + 86400000), minTier: "PRIVE", published: true } });
    const invite = await prisma.houseEvent.create({ data: { slug: "i", title: "Invite", kind: "PRIVATE_VIEWING", summary: "", description: "", startsAt: new Date(Date.now() + 86400000), inviteOnly: true, published: true } });
    const open = await prisma.houseEvent.create({ data: { slug: "o", title: "Open", kind: "MASTERCLASS", summary: "", description: "", startsAt: new Date(Date.now() + 86400000), capacity: 1, published: true } });
    expect((await registerForEvent(prive.id)).ok).toBe(false);
    expect((await registerForEvent(invite.id)).ok).toBe(false);
    expect((await registerForEvent(open.id)).ok).toBe(true);
    await customer("second@example.test");
    expect((await registerForEvent(open.id)).ok).toBe(false); // capacity reached
  });

  it("early-access pieces can only be added to the bag by Privé members and above", async () => {
    await prisma.country.create({ data: { code: "IN", name: "India", currency: "INR", shippingEnabled: true, checkoutEnabled: true, taxLabel: "GST", taxRatePercent: 3, postalPattern: "^[1-9][0-9]{5}$" } });
    const p = await makeProduct({ onHand: 3 });
    await prisma.product.update({ where: { id: p.id }, data: { earlyAccessUntil: new Date(Date.now() + 7 * 86400000) } });
    const u = await customer();
    const denied = await addToCart({ productId: p.id, quantity: 1 });
    expect(denied.ok).toBe(false);
    await prisma.membership.create({ data: { userId: u.id, tierCode: "PRIVE" } });
    const allowed = await addToCart({ productId: p.id, quantity: 1 });
    expect(allowed.ok).toBe(true);
  });
});

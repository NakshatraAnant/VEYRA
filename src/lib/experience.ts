import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { toMinor } from "./money";
import { notifyCustomer } from "./notify";

/**
 * VEYRA experience engine. Every point and achievement comes from a recorded activity row;
 * (userId, type, ref) is unique, so repeating an action never earns twice. Ownership-based rules
 * count only delivered, non-demo orders.
 */
export const XP: Record<string, number> = {
  LESSON_COMPLETED: 20, // overridden by the lesson's own xp
  GEM_DISCOVERED: 5,
  CHALLENGE_COMPLETED: 30, // overridden by the challenge's own xp
  DESIGN_SAVED: 10,
  BOARD_CREATED: 5,
  EVENT_ATTENDED: 40,
  REFERRAL_REGISTERED: 25,
  PURCHASE_DELIVERED: 60,
  PROFILE_COMPLETED: 15,
};

export const LEVELS = [
  { min: 0, name: "Initiate" },
  { min: 60, name: "Enthusiast" },
  { min: 200, name: "Scholar" },
  { min: 450, name: "Connoisseur" },
  { min: 900, name: "Collector" },
] as const;

export function levelFor(xp: number) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.min) idx = i; });
  const next = LEVELS[idx + 1];
  return { name: LEVELS[idx].name, index: idx, xp, nextAt: next?.min ?? null, nextName: next?.name ?? null, progress: next ? (xp - LEVELS[idx].min) / (next.min - LEVELS[idx].min) : 1 };
}

/** Record an activity once. Returns true if it was new. Then re-evaluates achievements and membership. */
export async function recordExperience(userId: string, type: string, ref = "", opts: { xp?: number; meta?: Prisma.InputJsonValue } = {}) {
  try {
    await prisma.experienceEvent.create({ data: { userId, type, ref, xp: opts.xp ?? XP[type] ?? 0, meta: opts.meta } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return false;
    throw e;
  }
  await evaluateAchievements(userId);
  const before = await prisma.membership.findUnique({ where: { userId }, select: { tierCode: true } });
  const after = await evaluateMembership(userId);
  // A new tier can itself complete a membership achievement, so evaluate once more after an upgrade.
  if (after && after.tierCode !== before?.tierCode) await evaluateAchievements(userId);
  return true;
}

export async function totalXp(userId: string) {
  const r = await prisma.experienceEvent.aggregate({ where: { userId }, _sum: { xp: true } });
  return r._sum.xp ?? 0;
}

type Rule = { type: string; count?: number; gemstone?: string; tier?: string };

async function ruleProgress(userId: string, rule: Rule): Promise<{ have: number; need: number }> {
  const need = rule.count ?? 1;
  switch (rule.type) {
    case "LESSONS_COMPLETED": {
      const have = await prisma.lessonProgress.count({ where: { userId, completedAt: { not: null }, ...(rule.gemstone ? { lesson: { gemstoneSlug: rule.gemstone } } : {}) } });
      return { have, need };
    }
    case "GEMS_DISCOVERED": return { have: await prisma.discoveredGem.count({ where: { userId } }), need };
    case "CHALLENGES_COMPLETED": return { have: await prisma.challengeProgress.count({ where: { userId, completedAt: { not: null } } }), need };
    case "DESIGNS_SAVED": return { have: await prisma.savedDesign.count({ where: { userId } }), need };
    case "BOARDS_CREATED": return { have: await prisma.styleBoard.count({ where: { userId } }), need };
    case "EVENTS_ATTENDED": return { have: await prisma.eventRegistration.count({ where: { userId, status: "ATTENDED" } }), need };
    case "DELIVERED_ORDERS": return { have: await prisma.order.count({ where: { userId, isDemo: false, status: "DELIVERED" } }), need };
    case "MEMBERSHIP_TIER": {
      const m = await prisma.membership.findUnique({ where: { userId }, include: { tier: true } });
      const target = await prisma.membershipTier.findUnique({ where: { code: rule.tier ?? "PRIVE" } });
      return { have: m && target && m.tier.sortOrder >= target.sortOrder ? 1 : 0, need: 1 };
    }
    default: return { have: 0, need };
  }
}

export async function achievementProgress(userId: string) {
  const [all, earned] = await Promise.all([
    prisma.achievement.findMany({ where: { active: true }, orderBy: [{ family: "asc" }, { sortOrder: "asc" }] }),
    prisma.customerAchievement.findMany({ where: { userId } }),
  ]);
  return Promise.all(all.map(async (a) => {
    const e = earned.find((x) => x.achievementId === a.id);
    const p = await ruleProgress(userId, a.rule as Rule);
    return { ...a, earnedAt: e?.earnedAt ?? null, have: Math.min(p.have, p.need), need: p.need };
  }));
}

export async function evaluateAchievements(userId: string) {
  const list = await achievementProgress(userId);
  for (const a of list) {
    if (a.earnedAt || a.have < a.need) continue;
    try {
      await prisma.customerAchievement.create({ data: { userId, achievementId: a.id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
    await prisma.experienceEvent.create({ data: { userId, type: "ACHIEVEMENT", ref: a.code, xp: a.xp } }).catch(() => {});
    await notifyCustomer(userId, `Achievement: ${a.name}`, a.description, "/account/achievements");
  }
}

/** Delivered, non-demo spend in paise. */
export async function verifiedSpendMinor(userId: string) {
  const r = await prisma.order.aggregate({ where: { userId, isDemo: false, status: "DELIVERED" }, _sum: { total: true } });
  return r._sum.total ? toMinor(r._sum.total) : 0;
}

/** Transparent eligibility: Discover for every member; Privé by verified spend or experience; Maison by invitation only. */
export async function membershipEligibility(userId: string) {
  const [tiers, spend, xp] = await Promise.all([prisma.membershipTier.findMany({ orderBy: { sortOrder: "asc" } }), verifiedSpendMinor(userId), totalXp(userId)]);
  return tiers.map((t) => {
    const bySpend = t.minSpend != null && spend >= toMinor(t.minSpend);
    const byXp = t.minXp != null && xp >= t.minXp;
    const open = !t.invitationOnly && t.minSpend == null && t.minXp == null;
    return { tier: t, eligible: !t.invitationOnly && (open || bySpend || byXp), spend, xp };
  });
}

export async function evaluateMembership(userId: string) {
  const [current, elig] = await Promise.all([prisma.membership.findUnique({ where: { userId }, include: { tier: true } }), membershipEligibility(userId)]);
  const best = elig.filter((e) => e.eligible).at(-1)?.tier;
  if (!best) return current;
  if (!current) return prisma.membership.create({ data: { userId, tierCode: best.code }, include: { tier: true } });
  // Never downgrade automatically, and never replace an invitation-based tier.
  if (current.source === "INVITED" || current.tier.sortOrder >= best.sortOrder) return current;
  const m = await prisma.membership.update({ where: { userId }, data: { tierCode: best.code }, include: { tier: true } });
  await notifyCustomer(userId, `Welcome to ${best.name}`, best.tagline, "/account/membership");
  return m;
}

export async function tierRank(userId: string | null | undefined) {
  if (!userId) return -1;
  const m = await prisma.membership.findUnique({ where: { userId }, include: { tier: true } });
  return m?.tier.sortOrder ?? 0;
}

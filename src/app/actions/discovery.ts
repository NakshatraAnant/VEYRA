"use server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { cardInclude, toCard, type ProductCardData } from "@/lib/catalog";
import { catalogueVocabulary, interpret, sanitise, type DiscoverFilters } from "@/lib/ai/discover";
import type { Prisma } from "@prisma/client";
import { toMinor } from "@/lib/money";

function whereFor(f: DiscoverFilters): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ status: "PUBLISHED" }];
  if (f.productType !== "ANY") and.push({ type: f.productType });
  if (f.categories.length) and.push({ category: { slug: { in: f.categories } } });
  if (f.gemstones.length) and.push({ gemstones: { some: { variety: { in: f.gemstones } } } });
  if (f.metalColours.length) and.push({ metalColour: { in: f.metalColours } });
  if (f.occasions.length) and.push({ occasion: { in: f.occasions } });
  if (f.minBudgetInr || f.maxBudgetInr) and.push({ price: { ...(f.minBudgetInr ? { gte: f.minBudgetInr } : {}), ...(f.maxBudgetInr ? { lte: f.maxBudgetInr } : {}) } });
  if (f.labGrown === "ONLY") and.push({ OR: [{ diamond: { origin: "LAB_GROWN" } }, { gemstones: { some: { isLabGrown: true } } }] });
  if (f.labGrown === "EXCLUDE") and.push({ NOT: { diamond: { origin: "LAB_GROWN" } } });
  return { AND: and };
}

export type DiscoverResult = { ok: true; provider: "anthropic" | "local"; model: string | null; note?: string; filters: DiscoverFilters; items: ProductCardData[]; relaxed: boolean } | { ok: false; error: string };

/** Natural-language discovery. Products are always queried from the catalogue; AI output is filters only. */
export async function discover(text: string): Promise<DiscoverResult> {
  const q = String(text ?? "").trim().slice(0, 500);
  if (q.length < 3) return { ok: false, error: "Describe what you're looking for" };
  if (!rateLimit(`discover:${await clientIp()}`, 12, 10 * 60_000).ok) return { ok: false, error: "Too many searches in a short time. Please try again in a few minutes." };
  const user = await getCurrentUser();
  const vocab = await catalogueVocabulary();
  let r;
  try {
    r = await interpret(q, vocab);
  } catch (e) {
    await prisma.aiRequestLog.create({ data: { userId: user?.id, feature: "DISCOVER", provider: "anthropic", model: process.env.AI_MODEL || "claude-opus-5-5", ok: false, error: (e as Error).message.slice(0, 300) } });
    const { localInterpret } = await import("@/lib/ai/discover");
    r = { filters: localInterpret(q, vocab), provider: "local" as const, model: null, inputTokens: 0, outputTokens: 0, note: "The AI service could not be reached, so the local keyword interpreter was used." };
  }
  await prisma.aiRequestLog.create({ data: { userId: user?.id, feature: "DISCOVER", provider: r.provider, model: r.model, inputTokens: r.inputTokens, outputTokens: r.outputTokens, ok: true } });
  const filters = sanitise(r.filters, vocab);
  let rows = await prisma.product.findMany({ where: whereFor(filters), include: cardInclude, take: 12, orderBy: { publishedAt: "desc" } });
  let relaxed = false;
  if (!rows.length && (filters.metalColours.length || filters.occasions.length)) {
    relaxed = true;
    rows = await prisma.product.findMany({ where: whereFor({ ...filters, metalColours: [], occasions: [] }), include: cardInclude, take: 12 });
  }
  return { ok: true, provider: r.provider, model: r.model, note: r.note, filters, items: rows.map(toCard), relaxed };
}

function hexToLab(hex: string) {
  const v = parseInt(hex.replace("#", ""), 16);
  const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => { const s = x / 255; return s > 0.04045 ? ((s + 0.055) / 1.055) ** 2.4 : s / 12.92; });
  const X = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047, Y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, Z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

/**
 * Visual search by colour: the browser extracts the dominant colour of an uploaded photo (the image never leaves the device),
 * and we rank gemstone families by perceptual (CIELAB) distance. This is colour matching, not image recognition.
 */
export async function searchByColour(hex: string): Promise<{ ok: true; matches: { name: string; slug: string; distance: number }[]; items: ProductCardData[] } | { ok: false; error: string }> {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return { ok: false, error: "Invalid colour" };
  if (!rateLimit(`colour:${await clientIp()}`, 30, 10 * 60_000).ok) return { ok: false, error: "Too many searches. Please wait a moment." };
  const guides = await prisma.gemstoneGuide.findMany({ select: { name: true, slug: true, colourHex: true } });
  const [l, a, b] = hexToLab(hex);
  const matches = guides.map((g) => { const [l2, a2, b2] = hexToLab(g.colourHex); return { name: g.name, slug: g.slug, distance: Math.round(Math.hypot(l - l2, a - a2, b - b2)) }; }).sort((x, y) => x.distance - y.distance).slice(0, 3);
  const rows = await prisma.product.findMany({ where: { status: "PUBLISHED", gemstones: { some: { OR: matches.map((m) => ({ variety: { contains: m.name.split(" ")[0], mode: "insensitive" as const } })) } } }, include: cardInclude, take: 12 });
  await prisma.aiRequestLog.create({ data: { feature: "VISUAL_SEARCH", provider: "local", ok: true } });
  return { ok: true, matches, items: rows.map(toCard) };
}

/** Gift finder: transparent rules over the catalogue (recipient's taste, occasion, budget). */
export async function giftFinder(input: { budget: number; occasion: string; style: string; month: number | null }): Promise<{ ok: true; items: ProductCardData[]; reasons: string[] } | { ok: false; error: string }> {
  const budget = Math.max(5000, Math.min(5e7, Number(input.budget) || 0));
  const reasons = [`Up to ₹${budget.toLocaleString("en-IN")}`];
  const and: Prisma.ProductWhereInput[] = [{ status: "PUBLISHED" }, { type: "JEWELLERY" }, { price: { lte: budget } }];
  const { BIRTHSTONES, gemBySlug } = await import("@/lib/gem-science");
  if (input.month) {
    const b = BIRTHSTONES.find((x) => x.month === input.month);
    const names = (b?.gems ?? []).map((s) => gemBySlug(s)!.name);
    if (names.length) { and.push({ OR: [...names.map((n) => ({ gemstones: { some: { variety: { contains: n, mode: "insensitive" as const } } } })), { personalisable: true }] }); reasons.push(`${b!.name} birthstone: ${names.join(" or ")} (or a personalised birthstone piece)`); }
  }
  if (input.style === "everyday") { and.push({ category: { slug: { in: ["earrings", "pendants", "bracelets", "chains", "rings"] } } }); reasons.push("Easy everyday forms"); }
  if (input.style === "statement") { and.push({ price: { gte: budget * 0.4 } }); reasons.push("Pieces with presence"); }
  if (input.occasion === "wedding") { and.push({ OR: [{ bridal: true }, { category: { slug: { in: ["wedding-bands", "jewellery-sets", "earrings"] } } }] }); reasons.push("Suited to weddings"); }
  if (input.occasion === "anniversary") reasons.push("Anniversary — consider engraving at checkout via concierge");
  const rows = await prisma.product.findMany({ where: { AND: and }, include: cardInclude, take: 8, orderBy: { price: "desc" } });
  return { ok: true, items: rows.map(toCard), reasons };
}

/** Side-by-side comparison data for up to four products by slug (from localStorage). */
export async function compareProducts(slugs: string[]) {
  const list = (Array.isArray(slugs) ? slugs : []).slice(0, 4).map(String);
  const rows = await prisma.product.findMany({ where: { slug: { in: list }, status: "PUBLISHED" }, include: { media: { take: 1, orderBy: { sortOrder: "asc" } }, gemstones: true, diamond: true, category: true } });
  return list.map((s) => rows.find((r) => r.slug === s)).filter(Boolean).map((p) => ({
    slug: p!.slug, name: p!.name, image: p!.media[0]?.url ?? null, priceMinor: toMinor(p!.price), category: p!.category.name,
    metal: [p!.metalPurity, p!.metalColour, p!.metalType].filter(Boolean).join(" ") || "—",
    gem: p!.gemstones.map((g) => `${g.variety}${g.caratWeight ? ` ${Number(g.caratWeight)} ct` : ""}`).join(", ") || (p!.diamond ? `${p!.diamond.origin === "NATURAL" ? "Natural" : "Laboratory-grown"} diamond ${Number(p!.diamond.caratWeight)} ct` : "—"),
    treatment: p!.gemstones.map((g) => g.treatment).filter(Boolean).join(", ") || "—",
    origin: p!.gemstones.map((g) => g.origin).filter(Boolean).join(", ") || "Not stated",
    fulfilment: p!.fulfilment.replace(/_/g, " ").toLowerCase(), returnable: p!.returnable ? `${p!.returnWindowDays} days` : "Not returnable", isDemo: p!.isDemo,
  }));
}

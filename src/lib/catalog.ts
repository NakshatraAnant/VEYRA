import "server-only";
import type { Prisma, ProductType, DiamondOrigin } from "@prisma/client";
import { prisma } from "./db";
import { availabilityLabel } from "./inventory";
import { toMinor } from "./money";

export interface Scope {
  categorySlug?: string;
  includeFlag?: "mens" | "personalisable"; // category OR flag
  flags?: Partial<Record<"featured" | "newArrival" | "highJewellery" | "bridal", boolean>>;
  type?: ProductType;
  types?: ProductType[];
  variety?: string;
  excludeVarieties?: string[];
  diamondOrigin?: DiamondOrigin;
  fancyColour?: boolean;
  hasDiamond?: boolean;
}

export type Filters = Partial<Record<"q" | "metal" | "metalColour" | "gem" | "shape" | "colour" | "origin" | "treatment" | "form" | "grouping" | "calibrated" | "certified" | "avail" | "min" | "max" | "size" | "style" | "occasion" | "caratMin" | "caratMax" | "sort" | "page" | "category", string>>;

export const PAGE_SIZE = 24;

export function scopeWhere(s: Scope): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ status: "PUBLISHED" }];
  if (s.categorySlug && s.includeFlag) and.push({ OR: [{ category: { slug: s.categorySlug } }, { [s.includeFlag]: true }] });
  else if (s.categorySlug) and.push({ category: { slug: s.categorySlug } });
  if (s.flags) for (const [k, v] of Object.entries(s.flags)) and.push({ [k]: v });
  if (s.type) and.push({ type: s.type });
  if (s.types) and.push({ type: { in: s.types } });
  if (s.variety) and.push({ gemstones: { some: { variety: { equals: s.variety, mode: "insensitive" } } } });
  if (s.excludeVarieties) and.push({ type: "LOOSE_GEMSTONE" }, { NOT: { gemstones: { some: { variety: { in: s.excludeVarieties, mode: "insensitive" } } } } });
  if (s.diamondOrigin) and.push({ diamond: { origin: s.diamondOrigin } });
  if (s.fancyColour) and.push({ diamond: { fancyColour: { not: null } } });
  if (s.hasDiamond) and.push({ diamond: { isNot: null } });
  return { AND: and };
}

function filterWhere(f: Filters, ids?: string[]): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [];
  if (ids) and.push({ id: { in: ids } });
  const list = (v?: string) => (v ? v.split(",").filter(Boolean).slice(0, 20) : []);
  if (f.category) and.push({ category: { slug: { in: list(f.category) } } });
  if (f.metal) and.push({ metalType: { in: list(f.metal) } });
  if (f.metalColour) and.push({ metalColour: { in: list(f.metalColour) } });
  if (f.style) and.push({ style: { in: list(f.style) } });
  if (f.occasion) and.push({ occasion: { in: list(f.occasion) } });
  if (f.size) and.push({ OR: list(f.size).map((s) => ({ ringSizes: { contains: s } })) });
  const gem: Prisma.ProductGemstoneWhereInput = {};
  if (f.gem) gem.variety = { in: list(f.gem) };
  if (f.colour) gem.colour = { in: list(f.colour) };
  if (f.treatment) gem.treatment = { in: list(f.treatment) };
  if (f.form) gem.form = { in: list(f.form) as never };
  if (f.grouping) gem.grouping = { in: list(f.grouping) as never };
  if (f.calibrated === "1") gem.calibrated = true;
  if (f.caratMin || f.caratMax) gem.caratWeight = { ...(f.caratMin ? { gte: Number(f.caratMin) } : {}), ...(f.caratMax ? { lte: Number(f.caratMax) } : {}) };
  if (Object.keys(gem).length) and.push({ gemstones: { some: gem } });
  if (f.shape) and.push({ OR: [{ gemstones: { some: { shape: { in: list(f.shape) } } } }, { diamond: { shape: { in: list(f.shape) } } }] });
  if (f.origin) and.push({ diamond: { origin: { in: list(f.origin) as DiamondOrigin[] } } });
  if (f.certified === "1") and.push({ documents: { some: { isIndependent: true } } });
  if (f.avail === "in_stock") and.push({ fulfilment: { in: ["READY_STOCK", "ONE_OF_ONE"] }, inventory: { onHand: { gt: 0 } } });
  if (f.avail === "made_to_order") and.push({ fulfilment: "MADE_TO_ORDER" });
  if (f.min || f.max) and.push({ price: { ...(f.min ? { gte: Number(f.min) } : {}), ...(f.max ? { lte: Number(f.max) } : {}) } });
  return and.length ? { AND: and } : {};
}

/** PostgreSQL full-text search (websearch syntax) with prefix/ILIKE fallback. */
export async function searchIds(q: string) {
  const term = q.trim().slice(0, 100);
  if (!term) return undefined;
  const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Product"
    WHERE status = 'PUBLISHED' AND (
      to_tsvector('english', coalesce("searchText", '')) @@ websearch_to_tsquery('english', ${term})
      OR "searchText" ILIKE ${like} OR name ILIKE ${like} OR sku ILIKE ${like}
    )
    ORDER BY ts_rank(to_tsvector('english', coalesce("searchText", '')), websearch_to_tsquery('english', ${term})) DESC
    LIMIT 500`;
  return rows.map((r) => r.id);
}

export const cardInclude = {
  media: { where: { type: "IMAGE" as const }, orderBy: { sortOrder: "asc" as const }, take: 2, select: { url: true, alt: true } },
  inventory: { select: { onHand: true, reserved: true } },
  gemstones: { select: { variety: true, isLabGrown: true }, take: 2 },
  diamond: { select: { origin: true } },
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ProductInclude;

type CardSource = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export function toCard(p: CardSource) {
  const badges: string[] = [];
  if (p.isOneOfOne) badges.push("One of One");
  else if (p.newArrival) badges.push("New");
  if (p.highJewellery) badges.push("High Jewellery");
  if (p.diamond?.origin === "LAB_GROWN") badges.push("Laboratory-grown");
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    category: p.category.name,
    priceMinor: toMinor(p.price),
    compareAtMinor: p.compareAtPrice ? toMinor(p.compareAtPrice) : null,
    image: p.media[0]?.url ?? null,
    image2: p.media[1]?.url ?? null,
    alt: p.media[0]?.alt ?? p.name,
    summary: p.shortDescription ?? null,
    isDemo: p.isDemo,
    badges,
    availability: availabilityLabel(p.fulfilment, p.inventory, { min: p.dispatchDaysMin, max: p.dispatchDaysMax }),
  };
}
export type ProductCardData = ReturnType<typeof toCard>;

export async function listProducts(scope: Scope, f: Filters) {
  const ids = f.q ? await searchIds(f.q) : undefined;
  const where: Prisma.ProductWhereInput = { AND: [scopeWhere(scope), filterWhere(f, ids)] };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    f.sort === "price_asc" ? [{ price: "asc" }] : f.sort === "price_desc" ? [{ price: "desc" }] : f.sort === "newest" ? [{ publishedAt: "desc" }] : [{ featured: "desc" }, { publishedAt: "desc" }];
  const page = Math.max(1, Number(f.page) || 1);
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: cardInclude }),
  ]);
  return { total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), items: rows.map(toCard) };
}

export type FacetKey = "metal" | "metalColour" | "gem" | "shape" | "colour" | "origin" | "treatment" | "form" | "grouping" | "size" | "style" | "occasion" | "category";
export type Facets = Partial<Record<FacetKey, string[]>> & { priceMax: number };

/** Facet values present within the current scope (so filters never offer empty options). */
export async function facetsFor(scope: Scope): Promise<Facets> {
  const rows = await prisma.product.findMany({
    where: scopeWhere(scope),
    take: 2000,
    select: {
      price: true, metalType: true, metalColour: true, style: true, occasion: true, ringSizes: true, category: { select: { slug: true } },
      gemstones: { select: { variety: true, shape: true, colour: true, treatment: true, form: true, grouping: true } },
      diamond: { select: { origin: true, shape: true } },
    },
  });
  const set = (vals: (string | null | undefined)[]) => [...new Set(vals.filter(Boolean) as string[])].sort();
  const sizes = set(rows.flatMap((r) => (r.ringSizes ? r.ringSizes.split(",").map((s) => s.trim()) : []))).sort((a, b) => Number(a) - Number(b));
  return {
    category: set(rows.map((r) => r.category.slug)),
    metal: set(rows.map((r) => r.metalType)),
    metalColour: set(rows.map((r) => r.metalColour)),
    style: set(rows.map((r) => r.style)),
    occasion: set(rows.map((r) => r.occasion)),
    size: sizes,
    gem: set(rows.flatMap((r) => r.gemstones.map((g) => g.variety))),
    shape: set([...rows.flatMap((r) => r.gemstones.map((g) => g.shape)), ...rows.map((r) => r.diamond?.shape)]),
    colour: set(rows.flatMap((r) => r.gemstones.map((g) => g.colour))),
    treatment: set(rows.flatMap((r) => r.gemstones.map((g) => g.treatment))),
    form: set(rows.flatMap((r) => r.gemstones.map((g) => g.form))),
    grouping: set(rows.flatMap((r) => r.gemstones.map((g) => g.grouping))),
    origin: set(rows.map((r) => r.diamond?.origin)),
    priceMax: Math.ceil(Math.max(0, ...rows.map((r) => Number(r.price))) / 1000) * 1000,
  };
}

export async function getProductBySlug(slug: string, opts: { preview?: boolean } = {}) {
  return prisma.product.findFirst({
    where: { slug, ...(opts.preview ? {} : { status: "PUBLISHED" }) },
    include: {
      category: true,
      collection: true,
      gemstones: { orderBy: { role: "asc" } },
      diamond: true,
      media: { orderBy: { sortOrder: "asc" } },
      documents: true,
      options: { orderBy: [{ dimension: "asc" }, { sortOrder: "asc" }] },
      inventory: true,
      verification: true,
      reviews: { where: { status: "APPROVED" }, include: { user: { select: { name: true } } }, take: 10 },
    },
  });
}

export async function relatedProducts(p: { id: string; categoryId: string }, take = 4) {
  const rows = await prisma.product.findMany({ where: { status: "PUBLISHED", categoryId: p.categoryId, id: { not: p.id } }, include: cardInclude, take, orderBy: { featured: "desc" } });
  return rows.map(toCard);
}

export async function productsByFlag(flag: "featured" | "newArrival" | "highJewellery" | "bridal", take = 8) {
  const rows = await prisma.product.findMany({ where: { status: "PUBLISHED", [flag]: true }, include: cardInclude, take, orderBy: { publishedAt: "desc" } });
  return rows.map(toCard);
}

/** Build the denormalised search document for a product. */
export function buildSearchText(p: { name: string; sku: string; shortDescription?: string | null; metalType?: string | null; metalColour?: string | null; style?: string | null }, extra: (string | null | undefined)[] = []) {
  return [p.name, p.sku, p.shortDescription, p.metalType, p.metalColour, p.style, ...extra].filter(Boolean).join(" ");
}

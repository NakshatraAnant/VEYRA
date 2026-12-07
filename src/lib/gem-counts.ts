import "server-only";
import { prisma } from "./db";
import { GEM_SCIENCE } from "./gem-science";

/** Published pieces per gem species, matched on disclosed gemstone variety or species. */
export async function gemPieceCounts() {
  const entries = await Promise.all(GEM_SCIENCE.map(async (g) => [g.slug, await prisma.product.count({ where: { status: "PUBLISHED", gemstones: { some: { OR: [{ variety: { contains: g.name, mode: "insensitive" } }, { species: { equals: g.name, mode: "insensitive" } }] } } } })] as const));
  return Object.fromEntries(entries) as Record<string, number>;
}

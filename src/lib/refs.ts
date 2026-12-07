import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

/** Sequential human-readable references, e.g. BSP-2026-00012. */
export async function nextRef(prefix: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
  const year = new Date().getFullYear();
  const key = `${prefix}-${year}`;
  const c = await tx.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } });
  return `${prefix}-${year}-${String(c.value).padStart(5, "0")}`;
}

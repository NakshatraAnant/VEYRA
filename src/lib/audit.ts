import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

export async function audit(actorId: string | null | undefined, action: string, entityType: string, entityId?: string | null, meta?: Prisma.InputJsonValue) {
  try {
    await prisma.auditLog.create({ data: { actorId: actorId ?? null, action, entityType, entityId: entityId ?? null, meta } });
  } catch (e) {
    console.error("[audit] failed", e);
  }
}

export async function logActivity(entityType: string, entityId: string, message: string, actorId?: string | null, kind = "NOTE") {
  await prisma.activity.create({ data: { entityType, entityId, message, actorId: actorId ?? null, kind } });
}

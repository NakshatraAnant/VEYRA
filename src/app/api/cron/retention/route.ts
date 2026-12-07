import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runRetentionJobs } from "@/lib/retention";

export const dynamic = "force-dynamic";

/** Scheduler entry point (e.g. a daily cron). Requires `Authorization: Bearer $CRON_SECRET`; disabled when no secret is set. */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || got.length !== secret.length || !timingSafeEqual(Buffer.from(got), Buffer.from(secret))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runRetentionJobs());
}

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can, isStaff } from "@/lib/rbac";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf", mp4: "video/mp4", glb: "model/gltf-binary" };
const ROOT = path.join(process.cwd(), ".data", "uploads");
/** Folders containing customer-private material. */
const PRIVATE = new Set(["bespoke", "returns", "trade", "sourcing", "inspection"]);

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (parts.length !== 2 || parts.some((p) => !/^[a-z0-9.-]+$/i.test(p) || p.includes(".."))) return new NextResponse("Not found", { status: 404 });
  const [folder, name] = parts;
  const ext = name.split(".").pop()!.toLowerCase();
  if (!MIME[ext]) return new NextResponse("Not found", { status: 404 });
  const full = path.join(ROOT, folder, name);
  if (!full.startsWith(ROOT + path.sep)) return new NextResponse("Not found", { status: 404 });
  const url = `/api/files/${folder}/${name}`;

  if (PRIVATE.has(folder)) {
    const user = await getCurrentUser();
    if (!user) return new NextResponse("Not found", { status: 404 });
    let allowed = isStaff(user.role) && (can(user.role, "enquiries.view") || can(user.role, "refunds.manage"));
    if (!allowed && folder === "bespoke") allowed = !!(await prisma.bespokeFile.findFirst({ where: { url, project: { OR: [{ userId: user.id }, { email: user.email }] } } }));
    if (!allowed && folder === "inspection") allowed = can(user.role, "orders.view") || !!(await prisma.inspectionMedia.findFirst({ where: { url, orderItem: { order: { userId: user.id } } } }));
    if (!allowed && folder === "returns") allowed = !!(await prisma.returnRequest.findFirst({ where: { userId: user.id, evidenceUrls: { has: url } } }));
    if (!allowed) return new NextResponse("Not found", { status: 404 });
  }
  try {
    const s = await stat(full);
    const buf = await readFile(full);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": MIME[ext], "Content-Length": String(s.size), "X-Content-Type-Options": "nosniff",
        "Cache-Control": PRIVATE.has(folder) ? "private, no-store" : "public, max-age=31536000, immutable",
        ...(ext === "pdf" ? { "Content-Disposition": `inline; filename="${name}"` } : {}),
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

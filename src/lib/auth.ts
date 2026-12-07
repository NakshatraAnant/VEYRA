import "server-only";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "./db";
import { randomToken, sha256 } from "./crypto";
import { can, isStaff, type Permission } from "./rbac";
import { env } from "./env";

export const SESSION_COOKIE = "veyra_session";
export const GUEST_COOKIE = "veyra_guest";
const SESSION_DAYS = 14;

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

export async function createSession(userId: string) {
  const token = randomToken();
  const h = await headers();
  await prisma.session.create({
    data: { id: sha256(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5), userAgent: h.get("user-agent")?.slice(0, 200) },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: env.isProd, path: "/", maxAge: SESSION_DAYS * 86400 });
  await prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await prisma.session.findUnique({
    where: { id: sha256(token) },
    include: { user: { select: { id: true, email: true, name: true, role: true, isActive: true, phone: true } } },
  });
  if (!s || s.expiresAt < new Date() || !s.user.isActive) return null;
  return s.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(next = "/account") {
  const u = await getCurrentUser();
  if (!u) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireStaff(permission?: Permission) {
  const u = await getCurrentUser();
  if (!u || !isStaff(u.role)) redirect("/admin/login");
  if (permission && !can(u.role, permission)) redirect("/admin?denied=" + encodeURIComponent(permission));
  return u;
}

/** For server actions: throws instead of redirecting. */
export async function assertPermission(permission: Permission) {
  const u = await getCurrentUser();
  if (!u || !can(u.role, permission)) throw new Error("Not authorised");
  return u;
}

/** Stable anonymous key for guest carts / wishlists (no personal data). */
export async function getGuestKey(create = false) {
  const jar = await cookies();
  let k = jar.get(GUEST_COOKIE)?.value;
  if (!k && create) {
    k = randomToken(18);
    jar.set(GUEST_COOKIE, k, { httpOnly: true, sameSite: "lax", secure: env.isProd, path: "/", maxAge: 60 * 86400 });
  }
  return k ?? null;
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

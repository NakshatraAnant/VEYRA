"use server";
import { recordExperience } from "@/lib/experience";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { clientIp, createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { mergeGuestData } from "@/lib/cart";
import { rateLimit } from "@/lib/rate-limit";
import { randomToken, sha256 } from "@/lib/crypto";
import { sendEmail } from "@/lib/notify";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { isStaff } from "@/lib/rbac";
import { emailSchema, loginSchema, passwordSchema, registerSchema, zodErrors, type FormState } from "@/lib/validation";

const safeNext = (n: unknown, fallback: string) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : fallback);

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!rateLimit(`register:${ip}`, 5, 15 * 60_000).ok) return { ok: false, error: "Too many attempts. Please try again later." };
  const parsed = registerSchema.safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password"), marketingConsent: fd.get("marketingConsent") === "on" });
  if (!parsed.success) return zodErrors(parsed.error);
  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { ok: false, error: "An account with this email already exists. Please sign in." };
  const user = await prisma.user.create({
    data: { email: parsed.data.email, name: parsed.data.name, passwordHash: await hashPassword(parsed.data.password), role: "CUSTOMER", profile: { create: { marketingConsent: parsed.data.marketingConsent } } },
  });
  await createSession(user.id);
  await mergeGuestData(user.id);
  await audit(user.id, "user.registered", "User", user.id);
  // Referral: recorded only for a valid code belonging to another client. The referrer earns experience, never money or discounts.
  const ref = String(fd.get("ref") ?? "");
  if (/^VEY-[0-9A-F]{8}$/.test(ref)) {
    const code = await prisma.referralCode.findUnique({ where: { code: ref } });
    if (code && code.userId !== user.id) {
      await prisma.referral.create({ data: { codeId: code.id, inviteeUserId: user.id } }).catch(() => null);
      await recordExperience(code.userId, "REFERRAL_REGISTERED", user.id).catch(() => null);
    }
  }
  return { ok: true, redirectTo: safeNext(fd.get("next"), "/account") };
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { ok: false, error: "Enter your email and password" };
  if (!rateLimit(`login:${ip}:${parsed.data.email}`, 8, 15 * 60_000).ok) return { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." };
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const valid = user && user.isActive && (await verifyPassword(parsed.data.password, user.passwordHash));
  if (!valid) {
    await audit(user?.id, "auth.login_failed", "User", user?.id, { email: parsed.data.email, ip });
    return { ok: false, error: "Email or password is incorrect" };
  }
  const adminArea = fd.get("area") === "admin";
  if (adminArea && !isStaff(user.role)) return { ok: false, error: "This account does not have staff access" };
  await createSession(user.id);
  if (!adminArea) await mergeGuestData(user.id);
  await audit(user.id, adminArea ? "auth.admin_login" : "auth.login", "User", user.id, { ip });
  return { ok: true, redirectTo: safeNext(fd.get("next"), adminArea ? "/admin" : isStaff(user.role) ? "/admin" : "/account") };
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function requestPasswordReset(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!rateLimit(`reset:${ip}`, 5, 15 * 60_000).ok) return { ok: false, error: "Too many requests. Please try again later." };
  const email = emailSchema.safeParse(fd.get("email"));
  if (!email.success) return { ok: false, error: "Enter a valid email address" };
  const user = await prisma.user.findUnique({ where: { email: email.data } });
  if (user && user.isActive) {
    const token = randomToken();
    await prisma.passwordResetToken.create({ data: { id: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 60 * 60_000) } });
    const link = `${env.appUrl}/account/reset-password?token=${token}`;
    await sendEmail(user.email, "Reset your VEYRA password", `Use this link within 60 minutes to reset your password:\n${link}\n\nIf you did not request this, you can ignore this email.`);
  }
  // Same response either way (no account enumeration)
  return { ok: true, message: env.isProd ? "If an account exists for that email, a reset link has been sent." : "If an account exists, a reset link has been sent. (Development: email delivery is not configured — the link is recorded in Admin › Messages and the server console.)" };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") || "");
  const pw = passwordSchema.safeParse(fd.get("password"));
  if (!pw.success) return { ok: false, fieldErrors: { password: pw.error.issues[0].message }, error: "Please choose a stronger password" };
  const rec = await prisma.passwordResetToken.findUnique({ where: { id: sha256(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) return { ok: false, error: "This reset link is invalid or has expired" };
  await prisma.$transaction([
    prisma.user.update({ where: { id: rec.userId }, data: { passwordHash: await hashPassword(pw.data) } }),
    prisma.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: rec.userId } }),
  ]);
  await audit(rec.userId, "auth.password_reset", "User", rec.userId);
  return { ok: true, message: "Your password has been updated. Please sign in." };
}

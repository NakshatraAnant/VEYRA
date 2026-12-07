import "server-only";
import { unstable_rethrow } from "next/navigation";
import { assertPermission, type CurrentUser } from "./auth";
import type { Permission } from "./rbac";
import type { FormState } from "./validation";

/** Wrap an admin mutation: permission check, error capture, consistent FormState. */
export async function act(perm: Permission, fn: (user: CurrentUser) => Promise<FormState | void>): Promise<FormState> {
  try {
    const user = await assertPermission(perm);
    const r = await fn(user as CurrentUser);
    return r ?? { ok: true, message: "Saved" };
  } catch (e) {
    unstable_rethrow(e);
    return { ok: false, error: (e as Error).message || "Something went wrong" };
  }
}

export const str = (fd: FormData, k: string, max = 2000) => { const v = String(fd.get(k) ?? "").trim().slice(0, max); return v || null; };
export const num = (fd: FormData, k: string) => { const v = String(fd.get(k) ?? "").trim(); if (!v) return null; const n = Number(v); if (!Number.isFinite(n)) throw new Error(`${k} must be a number`); return n; };
export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const fileOf = (fd: FormData, k: string) => { const f = fd.get(k); return f instanceof File && f.size > 0 ? f : null; };

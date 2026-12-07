import "server-only";
import { hmacSha256Hex, safeEqual } from "./crypto";
import { env } from "./env";

/** Signed token so guest customers can view their own order without an account. */
export const orderToken = (number: string) => hmacSha256Hex(env.sessionSecret || "dev", `order:${number}`).slice(0, 32);
export const verifyOrderToken = (number: string, t?: string | null) => !!t && safeEqual(orderToken(number), t);

import type { Prisma } from "@prisma/client";

type Dec = Prisma.Decimal | number | string | null | undefined;

/** Convert a Decimal/number to integer minor units (paise) to avoid float drift. */
export function toMinor(v: Dec): number {
  if (v === null || v === undefined) return 0;
  const s = typeof v === "object" ? v.toString() : String(v);
  const [i, f = ""] = s.split(".");
  const neg = i.startsWith("-");
  const whole = Math.abs(parseInt(i, 10) || 0);
  const frac = parseInt((f + "00").slice(0, 2), 10) || 0;
  const n = whole * 100 + frac;
  return neg ? -n : n;
}
export const fromMinor = (m: number) => Math.round(m) / 100;
export const num = (v: Dec) => fromMinor(toMinor(v));

export const CURRENCY_SYMBOLS: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£", AED: "AED ", SGD: "S$" };

export function formatMoney(amount: Dec, currency = "INR", opts: { decimals?: boolean } = {}) {
  const value = num(amount);
  const locale = currency === "INR" ? "en-IN" : "en-GB";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: opts.decimals ? 2 : 0,
    minimumFractionDigits: opts.decimals ? 2 : 0,
  }).format(value);
}

/** Indicative conversion for display only. Checkout always settles in INR until international payments are configured. */
export function convertFromINR(amountINR: Dec, rate: Dec) {
  return fromMinor(Math.round(toMinor(amountINR) * Number(rate ?? 1)));
}

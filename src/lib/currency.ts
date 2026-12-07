import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "./db";

export const CURRENCY_COOKIE = "veyra_currency";

export const getCurrencies = cache(async () => {
  const rows = await prisma.currency.findMany({ where: { enabled: true }, orderBy: { code: "asc" } });
  return rows.map((r) => ({ code: r.code, symbol: r.symbol, rate: Number(r.rateFromINR) }));
});

export const getDisplayCurrency = cache(async () => {
  const jar = await cookies();
  const code = jar.get(CURRENCY_COOKIE)?.value ?? "INR";
  const list = await getCurrencies();
  return list.find((c) => c.code === code) ?? { code: "INR", symbol: "₹", rate: 1 };
});

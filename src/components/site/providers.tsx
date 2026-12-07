"use client";
import { createContext, useContext } from "react";

export type DisplayCurrency = { code: string; symbol: string; rate: number };
const Ctx = createContext<DisplayCurrency>({ code: "INR", symbol: "₹", rate: 1 });
export const useCurrency = () => useContext(Ctx);

export function CurrencyProvider({ value, children }: { value: DisplayCurrency; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

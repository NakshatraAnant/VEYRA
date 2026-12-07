"use client";
import { useCurrency } from "@/components/site/providers";

function fmt(minor: number, code: string, rate: number) {
  const v = (minor / 100) * rate;
  return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-GB", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(v);
}

/** Displays an INR price, converted to the visitor's chosen display currency (indicative). */
export function Price({ minor, compareAt, className = "", forceINR = false }: { minor: number; compareAt?: number | null; className?: string; forceINR?: boolean }) {
  const c = useCurrency();
  const code = forceINR ? "INR" : c.code;
  const rate = forceINR ? 1 : c.rate;
  return (
    <span className={className}>
      {compareAt ? <s className="mr-2 text-graphite-300">{fmt(compareAt, code, rate)}</s> : null}
      <span>{fmt(minor, code, rate)}</span>
      {code !== "INR" ? <span className="ml-1 text-[10px] uppercase tracking-wider text-graphite-500" title="Indicative conversion. Charged in INR.">approx.</span> : null}
    </span>
  );
}

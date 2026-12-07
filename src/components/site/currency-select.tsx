"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setCurrency } from "@/app/actions/account";

export function CurrencySelect({ current, options, className = "" }: { current: string; options: { code: string }[]; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className={`inline-flex items-center gap-2 text-[12px] ${className}`}>
      <span className="sr-only">Display currency</span>
      <select aria-label="Display currency" disabled={pending} value={current} onChange={(e) => start(async () => { await setCurrency(e.target.value); router.refresh(); })} className="border border-current/30 bg-transparent px-2 py-1 text-[12px] uppercase tracking-wider">
        {options.map((o) => <option key={o.code} value={o.code} className="text-onyx">{o.code}</option>)}
      </select>
    </label>
  );
}

"use client";
import { useState, useTransition } from "react";
import { ProductGrid } from "@/components/product/product-card";
import { giftFinder } from "@/app/actions/discovery";
import type { ProductCardData } from "@/lib/catalog";

export function GiftFinder() {
  const [f, setF] = useState({ budget: 75000, occasion: "birthday", style: "everyday", month: "" });
  const [res, setRes] = useState<{ items: ProductCardData[]; reasons: string[] } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <form className="grid gap-4 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await giftFinder({ budget: f.budget, occasion: f.occasion, style: f.style, month: f.month ? Number(f.month) : null }); if (r.ok) setRes(r); }); }} data-testid="gift-form">
        <label className="text-[12px]">Budget (₹)<input type="number" min={5000} step={5000} className="input mt-1" value={f.budget} onChange={(e) => setF({ ...f, budget: Number(e.target.value) })} /></label>
        <label className="text-[12px]">Occasion<select className="input mt-1" value={f.occasion} onChange={(e) => setF({ ...f, occasion: e.target.value })}>{["birthday", "anniversary", "wedding", "thank-you", "just because"].map((o) => <option key={o}>{o}</option>)}</select></label>
        <label className="text-[12px]">Their style<select className="input mt-1" value={f.style} onChange={(e) => setF({ ...f, style: e.target.value })}><option value="everyday">Understated, everyday</option><option value="statement">Statement</option><option value="any">Not sure</option></select></label>
        <label className="text-[12px]">Birth month (optional)<select className="input mt-1" value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })}><option value="">—</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2000, i, 1).toLocaleString("en-GB", { month: "long" })}</option>)}</select></label>
        <div className="sm:col-span-4"><button className="btn-primary" disabled={pending}>{pending ? "Finding…" : "Find gifts"}</button></div>
      </form>
      {res && <div className="mt-10" data-testid="gift-results"><p className="text-[13px] text-graphite-500">Chosen because: {res.reasons.join(" · ")}</p><div className="mt-6">{res.items.length ? <ProductGrid items={res.items} wishlist={[]} /> : <p>No pieces match — try a higher budget or <a href="/concierge" className="underline">ask our concierge</a>.</p>}</div></div>}
    </div>
  );
}

"use client";
import { useState, useTransition } from "react";
import { ProductGrid } from "@/components/product/product-card";
import { discover, searchByColour, type DiscoverResult } from "@/app/actions/discovery";
import type { ProductCardData } from "@/lib/catalog";

const EXAMPLES = ["An emerald ring in yellow gold under 2 lakh", "Laboratory-grown diamond earrings for everyday", "A sapphire pendant as an anniversary gift", "Loose spinel, matched pair"];

export function DiscoverPanel({ aiConfigured, model }: { aiConfigured: boolean; model: string }) {
  const [text, setText] = useState("");
  const [res, setRes] = useState<DiscoverResult | null>(null);
  const [pending, start] = useTransition();
  const run = (q: string) => { setText(q); start(async () => setRes(await discover(q))); };
  return (
    <div>
      <p className="mb-4 inline-block border border-stone px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-graphite-500" data-testid="ai-mode">{aiConfigured ? `AI interpreter: ${model}` : "Local keyword interpreter — no AI model is configured"}</p>
      <form onSubmit={(e) => { e.preventDefault(); run(text); }} className="flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="discover-q">Describe what you are looking for</label>
        <input id="discover-q" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Describe the piece, the person, the occasion, the budget…" className="input flex-1 text-[16px]" data-testid="discover-input" />
        <button className="btn-primary" disabled={pending || text.trim().length < 3} data-testid="discover-submit">{pending ? "Looking…" : "Discover"}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">{EXAMPLES.map((e) => <button key={e} type="button" className="chip border-stone" onClick={() => run(e)}>{e}</button>)}</div>
      {res && !res.ok && <p className="mt-6 text-danger" role="alert">{res.error}</p>}
      {res?.ok && (
        <div className="mt-10" data-testid="discover-results">
          <p className="text-[14px] text-graphite-600">{res.filters.explanation}{res.relaxed && " No exact match — metal and occasion preferences were relaxed."}</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-graphite-500">Interpreted by {res.provider === "anthropic" ? `AI (${res.model})` : "the local keyword interpreter (not AI)"} · results are catalogue pieces only{res.note && ` · ${res.note}`}</p>
          <div className="mt-6">{res.items.length ? <ProductGrid items={res.items} wishlist={[]} /> : <p className="text-graphite-500">Nothing in the catalogue matches yet. Our <a className="underline" href="/sourcing">sourcing service</a> can look for it.</p>}</div>
        </div>
      )}
    </div>
  );
}

/** Reads the dominant colour of a photo entirely in the browser; only the colour value is sent to the server. */
export function ColourSearch() {
  const [hex, setHex] = useState<string | null>(null);
  const [res, setRes] = useState<{ matches: { name: string; slug: string; distance: number }[]; items: ProductCardData[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const onFile = (file: File) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = 48; c.height = 48;
      const ctx = c.getContext("2d")!; ctx.drawImage(img, 0, 0, 48, 48);
      const d = ctx.getImageData(12, 12, 24, 24).data; // centre crop
      const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
      for (let i = 0; i < d.length; i += 4) {
        const [r, g, b] = [d[i], d[i + 1], d[i + 2]]; const max = Math.max(r, g, b), min = Math.min(r, g, b);
        if (max - min < 25 || max < 40 || min > 225) continue; // skip greys, shadows, highlights
        const k = `${r >> 5}-${g >> 5}-${b >> 5}`; const e = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 }; e.n++; e.r += r; e.g += g; e.b += b; buckets.set(k, e);
      }
      const top = [...buckets.values()].sort((a, b) => b.n - a.n)[0];
      URL.revokeObjectURL(img.src);
      if (!top) { setErr("Couldn't find a clear colour — try a closer photo of the stone."); return; }
      const h = "#" + [top.r, top.g, top.b].map((x) => Math.round(x / top.n).toString(16).padStart(2, "0")).join("");
      setHex(h); setErr(null);
      start(async () => { const r = await searchByColour(h); if (r.ok) setRes(r); else setErr(r.error); });
    };
    img.src = URL.createObjectURL(file);
  };
  return (
    <div>
      <label className="btn-outline cursor-pointer">Upload a photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} data-testid="colour-upload" /></label>
      <p className="mt-2 text-[12px] text-graphite-500">Colour matching only: your photo stays on your device; we read its main colour and compare it with gemstone colours. This is not image recognition and cannot identify a stone.</p>
      {pending && <p className="mt-4 text-[13px]">Matching…</p>}
      {err && <p className="mt-4 text-danger text-[13px]">{err}</p>}
      {hex && res && (
        <div className="mt-6">
          <p className="flex items-center gap-3 text-[14px]"><span className="h-6 w-6 rounded-full border border-stone" style={{ background: hex }} /> Closest gemstone colours: {res.matches.map((m) => m.name).join(", ")}</p>
          <div className="mt-6"><ProductGrid items={res.items} wishlist={[]} /></div>
        </div>
      )}
    </div>
  );
}

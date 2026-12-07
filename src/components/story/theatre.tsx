"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Price } from "@/components/ui/price";
import type { ProductCardData } from "@/lib/catalog";

/** High Jewellery Theatre: one piece at a time under a spotlight. Keyboard: ← →. No autoplay. */
export function Theatre({ pieces }: { pieces: ProductCardData[] }) {
  const [i, setI] = useState(0);
  const n = pieces.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [go]);
  if (!n) return <p className="py-20 text-center text-porcelain/60">No high jewellery pieces are on stage at the moment.</p>;
  const p = pieces[i];
  return (
    <div className="relative grid min-h-[80vh] items-center gap-10 md:grid-cols-[1.2fr_1fr]" aria-roledescription="carousel" data-testid="theatre">
      <div className="relative aspect-square overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(241,238,231,0.18),transparent_60%)]" />
        {p.image && <img key={p.id} src={p.image} alt={p.alt} className="relative h-full w-full object-contain animate-fade-up" />}
        <span className="absolute bottom-3 left-3 text-[10px] uppercase tracking-[0.18em] text-porcelain/50">Illustrative artwork</span>
      </div>
      <div aria-live="polite">
        <p className="font-serif text-sm text-champagne">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</p>
        <h2 className="display mt-3 text-5xl md:text-6xl">{p.name}</h2>
        {p.summary && <p className="mt-5 max-w-md text-[15px] leading-relaxed text-porcelain/70">{p.summary}</p>}
        <p className="mt-6 text-[18px]"><Price minor={p.priceMinor} /></p>
        {p.isDemo && <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-porcelain/40">Demonstration product</p>}
        <div className="mt-8 flex flex-wrap gap-3"><Link href={`/product/${p.slug}`} className="btn-gold">View the piece</Link><Link href={`/concierge/appointment?purpose=${encodeURIComponent(`Private viewing — ${p.name}`)}`} className="btn-outline-light">Request a private viewing</Link></div>
        <div className="mt-12 flex gap-3"><button onClick={() => go(-1)} className="btn-outline-light" aria-label="Previous piece">←</button><button onClick={() => go(1)} className="btn-outline-light" aria-label="Next piece">→</button></div>
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ProductCardData } from "@/lib/catalog";
import { Price } from "@/components/ui/price";
import { CloseIcon } from "@/components/site/icons";
import { track } from "@/lib/analytics";

/** Lightweight product preview from a grid. Purchase happens on the product page, where configuration and size rules are enforced. */
export function QuickView({ p }: { p: ProductCardData }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; trigger?.focus(); };
  }, [open]);
  return (
    <>
      <button ref={triggerRef} type="button" onClick={() => { setOpen(true); track("product_quick_view", { id: p.id }); }} data-testid="quick-view" className="absolute inset-x-3 bottom-3 hidden translate-y-2 bg-ivory-50/95 py-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-onyx opacity-0 transition duration-300 focus:translate-y-0 focus:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 md:block" aria-haspopup="dialog">
        Quick view
      </button>
      {open && (
        <div className="pointer-events-auto fixed inset-0 z-[80] flex items-end justify-center bg-onyx/60 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={`${p.name} — quick view`} data-testid="quick-view-dialog" onClick={(e) => e.stopPropagation()} className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-ivory-50 md:grid-cols-2">
            <button ref={closeRef} onClick={() => setOpen(false)} className="absolute right-3 top-3 z-10 rounded-full bg-ivory-50/90 p-2" aria-label="Close quick view"><CloseIcon /></button>
            <div className="relative aspect-[4/5] bg-onyx-800">{p.image && <img src={p.image} alt={p.alt} className="absolute inset-0 h-full w-full object-cover" />}</div>
            <div className="flex flex-col p-6 md:p-8">
              <p className="text-[10.5px] uppercase tracking-[0.2em] text-graphite-500">{p.category}</p>
              <h2 className="mt-2 font-serif text-[28px] leading-tight text-onyx">{p.name}</h2>
              <p className="mt-1 text-[11px] text-graphite-500">Product ID {p.sku}{p.isDemo && " · Demonstration listing"}</p>
              <Price minor={p.priceMinor} compareAt={p.compareAtMinor} className="mt-4 text-[17px] text-onyx" />
              <p className={p.availability.state === "unavailable" ? "mt-1 text-[12.5px] text-danger" : "mt-1 text-[12.5px] text-graphite-600"}>{p.availability.label}</p>
              {p.summary && <p className="mt-5 text-[14px] leading-relaxed text-graphite-700">{p.summary}</p>}
              {p.badges.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{p.badges.map((b) => <span key={b} className="border border-ivory-200 px-2 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em]">{b}</span>)}</div>}
              <div className="mt-auto pt-8"><Link href={`/product/${p.slug}`} className="btn-primary w-full">View details &amp; purchase</Link>
                <p className="mt-3 text-center text-[11px] text-graphite-500">Sizes, configuration, certificates and delivery details are on the product page.</p></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

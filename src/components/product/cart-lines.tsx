"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";
import { Price } from "@/components/ui/price";
import { removeCartItem, toggleSaveForLater, updateCartQuantity } from "@/app/actions/cart";

export type CartLine = { id: string; slug: string; name: string; sku: string; image: string | null; quantity: number; maxQty: number; unitMinor: number; listUnitMinor: number; lineMinor: number; summary: { dimension: string; label: string }[]; availability: string; problem: string | null; isDemo: boolean };

export function CartLines({ lines, saved }: { lines: CartLine[]; saved: CartLine[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<unknown>) => start(async () => { setErr(null); const r = (await fn()) as { ok?: boolean; error?: string } | undefined; if (r && r.ok === false) setErr(r.error ?? "Could not update"); router.refresh(); });
  const Row = ({ l, savedRow }: { l: CartLine; savedRow?: boolean }) => (
    <li className="flex gap-5 py-6" data-testid={savedRow ? "saved-line" : "cart-line"}>
      <Link href={`/product/${l.slug}`} className="h-32 w-26 shrink-0 overflow-hidden bg-onyx sm:h-36 sm:w-28">{l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}</Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <div className="min-w-0">
            <Link href={`/product/${l.slug}`} className="font-serif text-xl leading-snug hover:text-champagne-700">{l.name}</Link>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-graphite-500">{l.sku}{l.isDemo ? " · demo" : ""}</p>
            {l.summary.length > 0 && <p className="mt-1 text-[12.5px] text-graphite">{l.summary.map((s) => s.label).join(" · ")}</p>}
            <p className={`mt-1 text-[12px] ${l.problem ? "text-danger" : "text-graphite-500"}`}>{l.problem ?? l.availability}</p>
          </div>
          <div className="text-right"><Price minor={l.lineMinor} className="text-[15px]" />{l.unitMinor !== l.listUnitMinor && <p className="text-[11px] text-success">Trade price applied</p>}</div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-3 text-[12px]">
          {!savedRow && (
            <label className="flex items-center gap-2">Qty
              <select aria-label={`Quantity for ${l.name}`} disabled={pending} value={l.quantity} onChange={(e) => run(() => updateCartQuantity(l.id, Number(e.target.value)))} className="border border-ivory-300 bg-transparent px-2 py-1">
                {Array.from({ length: Math.max(l.maxQty, l.quantity) }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
          )}
          <button disabled={pending} onClick={() => run(() => toggleSaveForLater(l.id, !savedRow))} className="underline underline-offset-4">{savedRow ? "Move to bag" : "Save for later"}</button>
          <button disabled={pending} onClick={() => run(() => removeCartItem(l.id))} className="text-graphite-500 underline underline-offset-4" data-testid="remove-line">Remove</button>
        </div>
      </div>
    </li>
  );
  return (
    <div>
      {err && <p role="alert" className="mb-4 border border-danger/30 bg-danger/5 px-4 py-2 text-[13px] text-danger">{err}</p>}
      <ul className="divide-y divide-ivory-200 border-y border-ivory-200">{lines.map((l) => <Row key={l.id} l={l} />)}</ul>
      {saved.length > 0 && (
        <div className="mt-12">
          <h2 className="font-serif text-2xl">Saved for later</h2>
          <ul className="mt-4 divide-y divide-ivory-200 border-y border-ivory-200">{saved.map((l) => <Row key={l.id} l={l} savedRow />)}</ul>
        </div>
      )}
    </div>
  );
}

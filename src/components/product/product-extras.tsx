"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { addToBoard, createBoard, toggleAlert } from "@/app/actions/experience";

export const COMPARE_KEY = "veyra:compare";
export function readCompare(): string[] { try { return JSON.parse(localStorage.getItem(COMPARE_KEY) ?? "[]"); } catch { return []; } }

export function ProductExtras({ productId, slug, signedIn, boards, alerts, soldOut }: { productId: string; slug: string; signedIn: boolean; boards: { id: string; name: string }[]; alerts: string[]; soldOut: boolean }) {
  const router = useRouter();
  const [inCompare, setInCompare] = useState(false);
  const [board, setBoard] = useState(boards[0]?.id ?? "__new");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setInCompare(readCompare().includes(slug)), [slug]);
  const compare = () => {
    const list = readCompare();
    const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug].slice(-4);
    localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    setInCompare(next.includes(slug));
    setMsg(next.includes(slug) ? `Added to compare (${next.length}/4).` : "Removed from compare.");
  };
  const toBoard = () => start(async () => {
    const r = board === "__new" ? await createBoard("My board", productId) : await addToBoard(board, productId);
    setMsg(r.ok ? "Saved to your board." : r.error); router.refresh();
  });
  const alert = (kind: "BACK_IN_STOCK" | "PRICE_CHANGE") => start(async () => { const r = await toggleAlert(productId, kind); setMsg(r.ok ? (r.active ? "Alert set — we'll notify you in your account." : "Alert removed.") : r.error); router.refresh(); });
  return (
    <div className="mt-6 border-t border-stone pt-5 text-[13px]" data-testid="product-extras">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={compare} className="link-underline uppercase tracking-[0.16em] text-[11px]" aria-pressed={inCompare} data-testid="compare-toggle">{inCompare ? "✓ In compare" : "Add to compare"}</button>
        {inCompare && <Link href="/compare" className="text-[11px] uppercase tracking-[0.16em] underline">View comparison</Link>}
        {signedIn ? (
          <>
            <span className="flex items-center gap-2">
              <select value={board} onChange={(e) => setBoard(e.target.value)} className="border border-stone bg-transparent px-2 py-1 text-[12px]" aria-label="Style board">{boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}<option value="__new">+ New board</option></select>
              <button type="button" disabled={pending} onClick={toBoard} className="text-[11px] uppercase tracking-[0.16em] link-underline" data-testid="add-to-board">Save to board</button>
            </span>
            {soldOut && <button type="button" disabled={pending} onClick={() => alert("BACK_IN_STOCK")} className="text-[11px] uppercase tracking-[0.16em] link-underline">{alerts.includes("BACK_IN_STOCK") ? "✓ Back-in-stock alert" : "Notify me when available"}</button>}
            <button type="button" disabled={pending} onClick={() => alert("PRICE_CHANGE")} className="text-[11px] uppercase tracking-[0.16em] link-underline" data-testid="price-alert">{alerts.includes("PRICE_CHANGE") ? "✓ Watching price" : "Watch price"}</button>
          </>
        ) : <Link href={`/account/login?next=/product/${slug}`} className="text-[11px] uppercase tracking-[0.16em] underline">Sign in to save to boards and set alerts</Link>}
      </div>
      {msg && <p className="mt-2 text-graphite-500" role="status">{msg}</p>}
    </div>
  );
}

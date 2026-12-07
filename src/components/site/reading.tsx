"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toggleSavedArticle } from "@/app/actions/experience";

/** Thin reading-progress bar for long articles. */
export function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => { const el = document.getElementById("article-body"); if (!el) return; const r = el.getBoundingClientRect(); const total = r.height - window.innerHeight; setP(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1); };
    on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on);
  }, []);
  return <div className="fixed inset-x-0 top-0 z-[55] h-[2px]" aria-hidden><div className="h-full bg-forest transition-[width] duration-150" style={{ width: `${p * 100}%` }} /></div>;
}

export function SaveArticle({ articleId, saved: initial, signedIn, slug }: { articleId: string; saved: boolean; signedIn: boolean; slug: string }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  if (!signedIn) return <Link href={`/account/login?next=/journal/${slug}`} className="text-[11px] uppercase tracking-[0.18em] link-underline">Sign in to save</Link>;
  return <button type="button" disabled={pending} aria-pressed={saved} onClick={() => start(async () => { const r = await toggleSavedArticle(articleId); if (r.ok) setSaved(r.saved); })} className="text-[11px] uppercase tracking-[0.18em] link-underline" data-testid="save-article">{saved ? "✓ Saved to your reading" : "Save article"}</button>;
}

"use client";
import { useEffect, useState } from "react";

/**
 * Cinematic opening — CSS only, about 2.6 s, once per browser session.
 * It never blocks shopping: the overlay ignores pointer events (only the Skip button is interactive),
 * it is skipped entirely for reduced-motion users, and Escape dismisses it.
 */
export function CinematicIntro() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (sessionStorage.getItem("veyra:intro")) return;
      sessionStorage.setItem("veyra:intro", "1");
    } catch { return; }
    setShow(true);
    const t = setTimeout(() => setShow(false), 2700);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setShow(false);
    window.addEventListener("keydown", k);
    return () => { clearTimeout(t); window.removeEventListener("keydown", k); };
  }, []);
  if (!show) return null;
  return (
    <div className="veyra-intro pointer-events-none fixed inset-0 z-[80] grid place-items-center bg-obsidian text-porcelain" data-testid="cinematic-intro" aria-hidden>
      <div className="text-center">
        <span className="veyra-intro-facet mx-auto block h-14 w-14 rotate-45 border border-champagne/70" />
        <p className="veyra-intro-word mt-8 font-serif text-5xl tracking-[0.4em] md:text-7xl">VEYRA</p>
        <p className="veyra-intro-line mt-4 text-[11px] uppercase tracking-[0.35em] text-stone/70">From earth to extraordinary</p>
      </div>
      <button type="button" onClick={() => setShow(false)} className="pointer-events-auto absolute bottom-8 right-8 text-[11px] uppercase tracking-[0.25em] text-stone/80 underline-offset-4 hover:underline" aria-label="Skip introduction">Skip</button>
    </div>
  );
}

"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const GemScene = dynamic(() => import("./gem-scene"), { ssr: false });

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

/** Progressive hero: static artwork renders immediately; the WebGL gem loads after idle on capable devices. */
export function HeroVisual({ fallback }: { fallback: string }) {
  const [enable3d, setEnable3d] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    const lowPower = nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 4) || (navigator.hardwareConcurrency ?? 8) < 4;
    // Phones get the static artwork only: it keeps the mobile JavaScript budget small and LCP fast.
    const small = window.matchMedia("(max-width: 767px)").matches;
    if (reduce || lowPower || small || !webglOk()) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const go = () => setEnable3d(true);
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 600);
  }, []);
  return (
    <div className="absolute inset-0" aria-hidden>
      <img src={fallback} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-60"}`} fetchPriority="high" />
      {enable3d && <div className={`absolute inset-0 transition-opacity duration-[1.6s] ${ready ? "opacity-100" : "opacity-0"}`}><GemScene onReady={() => setTimeout(() => setReady(true), 150)} /></div>}
    </div>
  );
}

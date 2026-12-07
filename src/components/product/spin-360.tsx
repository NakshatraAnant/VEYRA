"use client";
import { useRef, useState } from "react";

/** 360° viewer for a horizontal sprite sheet (frame count from the media label, e.g. "360 · 36 frames"). Drag or use arrow keys. */
export function Spin360({ url, alt, label }: { url: string; alt: string; label?: string | null }) {
  const frames = Number(label?.match(/(\d+)\s*frames/)?.[1] ?? 24);
  const [f, setF] = useState(0);
  const start = useRef<{ x: number; f: number } | null>(null);
  return (
    <div
      role="slider" tabIndex={0} aria-label={`${alt} — 360° view`} aria-valuemin={1} aria-valuemax={frames} aria-valuenow={f + 1}
      className="absolute inset-0 cursor-grab touch-none select-none bg-no-repeat active:cursor-grabbing"
      style={{ backgroundImage: `url(${url})`, backgroundSize: `${frames * 100}% 100%`, backgroundPosition: `${(f / Math.max(1, frames - 1)) * 100}% 0` }}
      onPointerDown={(e) => { start.current = { x: e.clientX, f }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (!start.current) return; const d = Math.round((e.clientX - start.current.x) / 12); setF((((start.current.f + d) % frames) + frames) % frames); }}
      onPointerUp={() => { start.current = null; }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") setF((x) => (x + 1) % frames); if (e.key === "ArrowLeft") setF((x) => (x - 1 + frames) % frames); }}
    />
  );
}

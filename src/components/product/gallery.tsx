"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { CloseIcon } from "@/components/site/icons";

const ModelViewer = dynamic(() => import("@/components/three/model-viewer"), { ssr: false, loading: () => <div className="grid h-full place-items-center text-[12px] text-ivory/60">Loading 3D model…</div> });
import { LazyInspector } from "@/components/three/lazy-inspector";
import { Spin360 } from "./spin-360";

export type GalleryMedia = { url: string; alt: string; label?: string | null; type?: string; illustrative?: boolean };

export function Gallery({ media, previewUrl, gemColour, name }: { media: GalleryMedia[]; previewUrl?: string | null; gemColour?: string | null; name: string }) {
  const items: GalleryMedia[] = previewUrl ? [{ url: previewUrl, alt: `${name} — your configuration (illustrative)`, label: "Your configuration" }, ...media] : media;
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState<"image" | "3d">("image");
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  useEffect(() => { if (previewUrl) setIdx(0); }, [previewUrl]);
  const cur = items[Math.min(idx, items.length - 1)];
  return (
    <div className="lg:sticky lg:top-32">
      <div className="flex flex-col-reverse gap-3 md:flex-row">
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:w-20 md:flex-col" role="tablist" aria-label="Product images">
          {items.map((m, i) => (
            <button key={m.url + i} role="tab" aria-selected={mode === "image" && i === idx} onClick={() => { setIdx(i); setMode("image"); }} className={clsx("relative aspect-[4/5] w-16 shrink-0 overflow-hidden border md:w-full", mode === "image" && i === idx ? "border-onyx" : "border-transparent opacity-70 hover:opacity-100")}>
              {m.type === "VIDEO" || m.type === "MODEL_3D" || m.type === "VIEW_360" ? <span className="grid h-full w-full place-items-center bg-onyx text-[10px] font-semibold uppercase tracking-wider text-champagne">{m.type === "VIDEO" ? "▶ Video" : m.type === "MODEL_3D" ? "3D model" : "360°"}</span> : <img src={m.url} alt="" className="h-full w-full object-cover" />}
            </button>
          ))}
          {gemColour && (
            <button role="tab" aria-selected={mode === "3d"} onClick={() => setMode("3d")} className={clsx("grid aspect-[4/5] w-16 shrink-0 place-items-center border bg-onyx text-[10px] font-semibold uppercase tracking-wider text-champagne md:w-full", mode === "3d" ? "border-champagne" : "border-transparent")}>3D</button>
          )}
        </div>
        <div className="relative flex-1">
          <div className="relative aspect-[4/5] overflow-hidden bg-onyx">
            {mode === "3d" && gemColour ? (
              <div className="absolute inset-0 text-ivory"><LazyInspector colour={gemColour} ior={1.7} label={`Generic 3D gem in the colour of ${name}`} /><p className="pointer-events-none absolute bottom-3 left-3 right-3 text-center text-[10.5px] text-ivory/60">Generic 3D gemstone in this piece&apos;s gem colour — not a scan of this specific stone. Drag to rotate, scroll to zoom.</p></div>
            ) : cur.type === "MODEL_3D" ? (
              <div className="absolute inset-0"><ModelViewer url={cur.url} /><p className="pointer-events-none absolute bottom-3 left-3 right-3 text-center text-[10.5px] text-ivory/60">{cur.illustrative ? "Illustrative 3D model" : "3D model of this piece"} — drag to rotate.</p></div>
            ) : cur.type === "VIEW_360" ? (
              <div className="absolute inset-0"><Spin360 url={cur.url} alt={cur.alt} label={cur.label} /><p className="pointer-events-none absolute bottom-3 left-3 right-3 text-center text-[10.5px] text-ivory/60">Drag to turn the piece.</p></div>
            ) : cur.type === "VIDEO" ? (
              <video key={cur.url} src={cur.url} controls muted playsInline preload="metadata" aria-label={cur.alt} className="absolute inset-0 h-full w-full bg-onyx object-contain" />
            ) : (
              <button className="absolute inset-0 cursor-zoom-in" onClick={() => setZoom(true)} aria-label="Open full-screen image">
                <img src={cur.url} alt={cur.alt} fetchPriority={idx === 0 ? "high" : "auto"} className="h-full w-full object-cover" />
              </button>
            )}
            {mode === "image" && cur.label && <span className="absolute left-3 top-3 bg-ivory-50/90 px-2 py-1 text-[10px] uppercase tracking-[0.16em]">{cur.label}</span>}
          </div>
          {(mode === "3d" || cur.illustrative) && mode !== "3d" && <p className="mt-2 text-[11px] text-graphite-500">Illustrative artwork — not a photograph of this exact piece.</p>}
        </div>
      </div>
      {zoom && (!cur.type || cur.type === "IMAGE") && (
        <div className="fixed inset-0 z-[90] bg-onyx" role="dialog" aria-label="Image zoom">
          <button onClick={() => setZoom(false)} className="absolute right-4 top-4 z-10 rounded-full bg-ivory-50 p-2" aria-label="Close"><CloseIcon /></button>
          <div className="h-full w-full overflow-hidden" onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}>
            <img src={cur.url} alt={cur.alt} className="h-full w-full object-contain transition-transform duration-300 md:scale-[1.8]" style={{ transformOrigin: origin }} />
          </div>
        </div>
      )}
    </div>
  );
}

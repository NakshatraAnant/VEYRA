"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { Cut } from "./gem-inspector";

const GemInspector = dynamic(() => import("./gem-inspector"), { ssr: false, loading: () => null });

/** Loads three.js only when this component mounts on a WebGL-capable device; otherwise shows a CSS facet. */
export function LazyInspector(props: { colour: string; ior: number; cut?: Cut; metal?: string; label: string }) {
  const [gl, setGl] = useState<boolean | null>(null);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    try { const c = document.createElement("canvas"); setGl(!!(c.getContext("webgl2") || c.getContext("webgl"))); } catch { setGl(false); }
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return (
    <div className="relative h-full w-full" role="img" aria-label={props.label}>
      {gl ? (
        <GemInspector colour={props.colour} ior={props.ior} cut={props.cut} metal={props.metal} autoRotate={!reduce} />
      ) : (
        <div className="grid h-full place-items-center">
          <span className="block h-32 w-32 rotate-45 border border-white/20" style={{ background: `linear-gradient(135deg, ${props.colour}55, ${props.colour} 55%, #000a)` }} />
          {gl === false && <p className="absolute bottom-3 text-[11px] text-current/60">3D needs WebGL — showing a static preview.</p>}
        </div>
      )}
    </div>
  );
}

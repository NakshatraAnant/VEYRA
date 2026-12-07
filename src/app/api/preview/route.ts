import { NextResponse } from "next/server";
import { renderArt, GEM_COLOURS, type Composition, type GemShape, type Metal } from "@/lib/art";

const COMPOSITIONS: Composition[] = ["ring", "solitaire", "halo", "band", "earrings", "studs", "necklace", "pendant", "bracelet", "tennis", "bangle", "chain", "brooch", "cufflinks", "set", "loose", "pair", "parcel", "signet"];
const SHAPES: GemShape[] = ["round", "oval", "cushion", "emerald", "pear", "marquise", "princess", "cabochon"];
const METALS: Metal[] = ["yellow", "white", "rose"];

/** Renders an illustrative configuration preview (whitelisted parameters only). */
export function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const composition = COMPOSITIONS.find((c) => c === u.get("c")) ?? "solitaire";
  const shape = SHAPES.find((s) => s === u.get("s")) ?? "round";
  const metal = METALS.find((m) => m === u.get("m")) ?? "yellow";
  const gemKey = u.get("g") ?? "diamond";
  const gem = Object.prototype.hasOwnProperty.call(GEM_COLOURS, gemKey) ? gemKey : "diamond";
  const svg = renderArt({ composition, shape, metal, gem, backdrop: "onyx", seed: 1 });
  return new NextResponse(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400, immutable", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } });
}

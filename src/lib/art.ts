// Procedural, original SVG artwork for VEYRA (gemstones & jewellery compositions).
// Used to produce demonstration imagery; replace with real photography before launch.

export type GemShape = "round" | "oval" | "cushion" | "emerald" | "pear" | "marquise" | "princess" | "cabochon";
export type Backdrop = "onyx" | "ivory" | "emerald" | "graphite" | "champagne";
export type Metal = "yellow" | "white" | "rose";
export type Composition =
  | "ring" | "solitaire" | "halo" | "band" | "earrings" | "studs" | "necklace" | "pendant" | "bracelet" | "tennis"
  | "bangle" | "chain" | "brooch" | "cufflinks" | "set" | "loose" | "pair" | "parcel" | "signet";

export const GEM_COLOURS: Record<string, string> = {
  emerald: "#1f8a5b", ruby: "#b3123d", sapphire: "#1f3fa6", "pink sapphire": "#e0588f", "yellow sapphire": "#e9b931", padparadscha: "#f08a6b",
  tourmaline: "#d94a82", "green tourmaline": "#3e8a4f", paraiba: "#2ec4c9", spinel: "#c21e56", tanzanite: "#5a49c6", aquamarine: "#86cbe0",
  morganite: "#f0b4a4", garnet: "#7b1222", tsavorite: "#24a04a", amethyst: "#8c4fc2", citrine: "#e8a536", topaz: "#4aa3db",
  "imperial topaz": "#e98a3b", peridot: "#9cbc2a", opal: "#e8e6f2", diamond: "#eef2f7", "yellow diamond": "#f2d24b", "pink diamond": "#f2a7c0",
  alexandrite: "#3d7a6d", zircon: "#5fb7d6", kunzite: "#e8a6d6", moonstone: "#dfe6ee",
};

const METALS: Record<Metal, [string, string, string]> = {
  yellow: ["#f6e2a2", "#d4af37", "#8a6a1c"],
  white: ["#ffffff", "#d3d7dc", "#8a9099"],
  rose: ["#f7d2c2", "#d79a83", "#94594a"],
};

const BACKDROPS: Record<Backdrop, [string, string, string]> = {
  // Natural-material palette: obsidian, porcelain limestone, forest, charcoal, warm stone.
  onyx: ["#2c2d29", "#1c1d1a", "#121310"],
  ivory: ["#f7f5f0", "#ece7de", "#d8d0c3"],
  emerald: ["#435549", "#2e3b33", "#1c241f"],
  graphite: ["#3a3c36", "#272924", "#181916"],
  champagne: ["#efe9de", "#d8d0c3", "#b4a48a"],
};

function clamp(n: number, a = 0, b = 255) { return Math.max(a, Math.min(b, n)); }
function hexToRgb(h: string) { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
function rgbToHex([r, g, b]: number[]) { return "#" + [r, g, b].map((x) => clamp(Math.round(x)).toString(16).padStart(2, "0")).join(""); }
/** amt in [-1, 1]: negative darkens, positive lightens */
export function shade(hex: string, amt: number) {
  const c = hexToRgb(hex);
  return rgbToHex(c.map((x) => (amt < 0 ? x * (1 + amt) : x + (255 - x) * amt)));
}

type Pt = [number, number];
const f = (n: number) => n.toFixed(1);
const poly = (pts: Pt[], fill: string, extra = "") => `<polygon points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(" ")}" fill="${fill}" ${extra}/>`;

function outlinePoints(shape: GemShape, cx: number, cy: number, r: number, n = 16): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    let x = 0, y = 0;
    switch (shape) {
      case "oval": x = Math.sin(t) * r * 0.74; y = -Math.cos(t) * r; break;
      case "cushion": { const k = Math.pow(Math.pow(Math.abs(Math.cos(t)), 4) + Math.pow(Math.abs(Math.sin(t)), 4), -0.25); x = Math.sin(t) * r * 0.9 * k * 0.95; y = -Math.cos(t) * r * 0.9 * k; break; }
      case "pear": x = Math.sin(t) * Math.sin(t / 2) * r * 0.86; y = -Math.cos(t) * r; break;
      case "marquise": x = Math.sin(t) * Math.abs(Math.sin(t)) * r * 0.55; y = -Math.cos(t) * r; break;
      default: x = Math.sin(t) * r; y = -Math.cos(t) * r;
    }
    pts.push([cx + x, cy + y]);
  }
  return pts;
}

function stepRect(cx: number, cy: number, w: number, h: number, cut: number): Pt[] {
  return [[cx - w + cut, cy - h], [cx + w - cut, cy - h], [cx + w, cy - h + cut], [cx + w, cy + h - cut], [cx + w - cut, cy + h], [cx - w + cut, cy + h], [cx - w, cy + h - cut], [cx - w, cy - h + cut]];
}

let uid = 0;
/** A faceted (or cabochon) gemstone rendered top-down with light-dependent facet shading. */
export function gem(shape: GemShape, cx: number, cy: number, r: number, colour: string, opts: { rotate?: number; variety?: string } = {}) {
  const id = `g${uid++}`;
  const rot = opts.rotate ? ` transform="rotate(${opts.rotate} ${cx} ${cy})"` : "";
  if (shape === "cabochon" || opts.variety === "opal") {
    const isOpal = opts.variety === "opal";
    const play = isOpal
      ? ["#5ad1c9", "#f2a65a", "#8e7cf0", "#7fe08a", "#f06a9b"].map((c, i) => `<ellipse cx="${f(cx + Math.cos(i * 1.7) * r * 0.35)}" cy="${f(cy + Math.sin(i * 2.3) * r * 0.42)}" rx="${f(r * 0.32)}" ry="${f(r * 0.2)}" fill="${c}" opacity="0.55" transform="rotate(${i * 37} ${cx} ${cy})"/>`).join("")
      : "";
    return `<g${rot}><defs><radialGradient id="${id}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${shade(colour, 0.65)}"/><stop offset="0.45" stop-color="${colour}"/><stop offset="1" stop-color="${shade(colour, -0.6)}"/></radialGradient><clipPath id="${id}c"><ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.78)}" ry="${f(r)}"/></clipPath></defs>
<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.78)}" ry="${f(r)}" fill="url(#${id})"/>
<g clip-path="url(#${id}c)" style="mix-blend-mode:screen">${play}</g>
<ellipse cx="${f(cx - r * 0.22)}" cy="${f(cy - r * 0.42)}" rx="${f(r * 0.28)}" ry="${f(r * 0.14)}" fill="#fff" opacity="0.55" transform="rotate(-30 ${cx} ${cy})"/>
<ellipse cx="${cx}" cy="${cy}" rx="${f(r * 0.78)}" ry="${f(r)}" fill="none" stroke="${shade(colour, -0.7)}" stroke-opacity="0.5" stroke-width="${f(r * 0.02)}"/></g>`;
  }
  const isDiamond = (opts.variety ?? "").includes("diamond");
  const light: Pt = [-0.6, -0.8];
  const facetFill = (pts: Pt[], bias: number) => {
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length - cx;
    const my = pts.reduce((s, p) => s + p[1], 0) / pts.length - cy;
    const len = Math.hypot(mx, my) || 1;
    const d = (mx / len) * light[0] + (my / len) * light[1];
    const amt = d * (isDiamond ? 0.55 : 0.42) + bias;
    return shade(colour, amt > 0 ? Math.min(amt, 0.85) : Math.max(amt, -0.75));
  };
  let body = "";
  if (shape === "emerald" || shape === "princess") {
    const w = shape === "emerald" ? r * 0.7 : r * 0.86, h = shape === "emerald" ? r : r * 0.86;
    const cut = shape === "emerald" ? r * 0.22 : r * 0.04;
    const rings = [1, 0.84, 0.68, 0.5].map((s) => stepRect(cx, cy, w * s, h * s, cut * s));
    for (let k = 0; k < 3; k++) {
      const a = rings[k], b = rings[k + 1];
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        const quad: Pt[] = [a[i], a[j], b[j], b[i]];
        body += poly(quad, facetFill(quad, (k % 2 ? 0.12 : -0.08)), `stroke="${shade(colour, -0.55)}" stroke-opacity="0.35" stroke-width="0.8"`);
      }
    }
    body += poly(rings[3], `url(#${id}t)`, `stroke="${shade(colour, -0.5)}" stroke-opacity="0.3" stroke-width="0.8"`);
    body += `<line x1="${f(rings[0][0][0])}" y1="${f(rings[0][0][1])}" x2="${f(rings[3][0][0])}" y2="${f(rings[3][0][1])}" stroke="#fff" stroke-opacity="0.25"/>`;
  } else {
    const P = outlinePoints(shape, cx, cy, r, 16);
    const Q: Pt[] = [];
    for (let j = 0; j < 8; j++) { const p = P[2 * j + 1]; Q.push([cx + (p[0] - cx) * 0.55, cy + (p[1] - cy) * 0.55]); }
    for (let j = 0; j < 8; j++) {
      const p0 = P[2 * j], p1 = P[2 * j + 1], p2 = P[(2 * j + 2) % 16], q = Q[j], qn = Q[(j + 1) % 8];
      const t1: Pt[] = [p0, p1, q], t2: Pt[] = [p1, p2, q], t3: Pt[] = [q, p2, qn];
      const st = `stroke="${shade(colour, -0.6)}" stroke-opacity="0.3" stroke-width="0.7"`;
      body += poly(t1, facetFill(t1, -0.05), st) + poly(t2, facetFill(t2, 0.08), st) + poly(t3, facetFill(t3, 0.18), st);
    }
    body += poly(Q, `url(#${id}t)`, `stroke="${shade(colour, -0.5)}" stroke-opacity="0.35" stroke-width="0.8"`);
    // star facets on table
    const T = Q.map((q) => [cx + (q[0] - cx) * 0.45, cy + (q[1] - cy) * 0.45] as Pt);
    for (let j = 0; j < 8; j += 2) body += poly([Q[j], Q[(j + 1) % 8], T[j]], "#fff", `opacity="0.07"`);
  }
  const sparkle = [[-0.3, -0.35, 0.09], [0.28, -0.1, 0.05], [-0.1, 0.3, 0.04]].map(([dx, dy, s]) =>
    `<path d="M${f(cx + dx * r)} ${f(cy + dy * r - s * r)} L${f(cx + dx * r + s * r * 0.18)} ${f(cy + dy * r)} L${f(cx + dx * r)} ${f(cy + dy * r + s * r)} L${f(cx + dx * r - s * r * 0.18)} ${f(cy + dy * r)}Z M${f(cx + dx * r - s * r)} ${f(cy + dy * r)} L${f(cx + dx * r)} ${f(cy + dy * r + s * r * 0.18)} L${f(cx + dx * r + s * r)} ${f(cy + dy * r)} L${f(cx + dx * r)} ${f(cy + dy * r - s * r * 0.18)}Z" fill="#fff" opacity="${isDiamond ? 0.95 : 0.8}"/>`).join("");
  return `<g${rot}><defs><linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(colour, isDiamond ? 0.7 : 0.45)}"/><stop offset="0.55" stop-color="${colour}"/><stop offset="1" stop-color="${shade(colour, -0.35)}"/></linearGradient></defs>${body}${sparkle}</g>`;
}

function metalDefs(metal: Metal, id: string) {
  const [l, m, d] = METALS[metal];
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset="0.35" stop-color="${m}"/><stop offset="0.6" stop-color="${l}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
}

const smallStones = (pts: Pt[], r: number, colour: string, variety = "diamond") => pts.map(([x, y]) => gem("round", x, y, r, colour, { variety })).join("");

function arcPoints(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] {
  return Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; });
}

export interface ArtSpec {
  composition: Composition;
  gem?: string; // variety key into GEM_COLOURS
  shape?: GemShape;
  metal?: Metal;
  backdrop?: Backdrop;
  accent?: string; // accent stone variety
  zoom?: number; // macro framing
  width?: number;
  height?: number;
  seed?: number;
}

export function renderArt(spec: ArtSpec) {
  uid = (spec.seed ?? 0) * 1000;
  const W = spec.width ?? 800, H = spec.height ?? 1000;
  const bd = BACKDROPS[spec.backdrop ?? "onyx"];
  const variety = spec.gem ?? "diamond";
  const colour = GEM_COLOURS[variety] ?? variety;
  const shape = spec.shape ?? "round";
  const metal = spec.metal ?? "yellow";
  const accentColour = GEM_COLOURS[spec.accent ?? "diamond"];
  const mid = `m${uid}`;
  const cx = W / 2, cy = H / 2;
  const S = (Math.min(W, H / 1.25) / 800) * 1.28 * (spec.zoom ?? 1);
  let art = "";
  const shadow = (y: number, rx: number) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${rx * 0.12}" fill="#000" opacity="${spec.backdrop === "ivory" || spec.backdrop === "champagne" ? 0.16 : 0.5}" filter="url(#blur)"/>`;
  const M = `url(#${mid})`;
  switch (spec.composition) {
    case "ring": case "solitaire": case "halo": case "signet": {
      const by = cy + 110 * S, rx = 175 * S, ry = 62 * S, sw = 24 * S;
      art += shadow(by + ry + 40 * S, rx * 1.1);
      art += `<path d="M${cx - rx} ${by} A${rx} ${ry} 0 0 1 ${cx + rx} ${by}" fill="none" stroke="${METALS[metal][2]}" stroke-width="${sw}"/>`;
      art += `<path d="M${cx - rx} ${by} A${rx} ${ry} 0 0 0 ${cx + rx} ${by}" fill="none" stroke="${M}" stroke-width="${sw}"/>`;
      if (spec.composition === "signet") {
        art += `<rect x="${cx - 80 * S}" y="${by - ry - 70 * S}" width="${160 * S}" height="${110 * S}" rx="${30 * S}" fill="${M}"/>`;
        art += gem("cabochon", cx, by - ry - 15 * S, 42 * S, colour, { variety, rotate: 90 });
        break;
      }
      const gy = by - ry - 95 * S, gr = (spec.composition === "halo" ? 70 : 92) * S;
      art += `<path d="M${cx - 34 * S} ${by - ry + 6 * S} L${cx - 20 * S} ${gy + 30 * S} L${cx + 20 * S} ${gy + 30 * S} L${cx + 34 * S} ${by - ry + 6 * S}Z" fill="${M}"/>`;
      if (spec.composition === "halo") {
        art += smallStones(arcPoints(cx, gy, gr + 26 * S, (gr + 26 * S) * (shape === "oval" || shape === "pear" ? 1.25 : 1), 0, Math.PI * 2 * (17 / 18), 18), 12 * S, accentColour);
      }
      art += gem(shape, cx, gy, gr, colour, { variety });
      for (const a of [-0.8, 0.8, -2.35, 2.35]) art += `<circle cx="${f(cx + Math.sin(a) * gr * 0.86)}" cy="${f(gy - Math.cos(a) * gr * 0.86)}" r="${7 * S}" fill="${M}"/>`;
      break;
    }
    case "band": {
      const by = cy + 40 * S, rx = 190 * S, ry = 80 * S, sw = 34 * S;
      art += shadow(by + ry + 40 * S, rx * 1.1);
      art += `<ellipse cx="${cx}" cy="${by}" rx="${rx}" ry="${ry}" fill="none" stroke="${METALS[metal][2]}" stroke-width="${sw}"/>`;
      art += `<path d="M${cx - rx} ${by} A${rx} ${ry} 0 0 0 ${cx + rx} ${by}" fill="none" stroke="${M}" stroke-width="${sw}"/>`;
      if (spec.gem) art += smallStones(arcPoints(cx, by, rx, ry, Math.PI * 0.15, Math.PI * 0.85, 9), 11 * S, colour, variety);
      break;
    }
    case "earrings": case "studs": {
      for (const dx of [-130, 130]) {
        const x = cx + dx * S;
        if (spec.composition === "studs") { art += gem(shape, x, cy, 80 * S, colour, { variety }); art += shadow(cy + 150 * S, 60 * S); continue; }
        art += gem("round", x, cy - 200 * S, 26 * S, accentColour, { variety: "diamond" });
        art += `<line x1="${x}" y1="${cy - 172 * S}" x2="${x}" y2="${cy - 110 * S}" stroke="${M}" stroke-width="${5 * S}"/>`;
        art += gem(shape === "round" ? "pear" : shape, x, cy, 100 * S, colour, { variety });
      }
      if (spec.composition === "earrings") art += shadow(cy + 190 * S, 260 * S);
      break;
    }
    case "necklace": case "pendant": case "set": {
      const isPendant = spec.composition === "pendant";
      const top = cy - 300 * S, ctrl = isPendant ? cy + 20 * S : cy + 120 * S;
      const bottom = (top + ctrl) / 2;
      const span = isPendant ? 200 : 270;
      art += `<path d="M${cx - span * S} ${top} Q ${cx} ${ctrl} ${cx + span * S} ${top}" fill="none" stroke="${M}" stroke-width="${3 * S}" stroke-dasharray="${isPendant ? "" : `${6 * S} ${3 * S}`}"/>`;
      if (!isPendant) {
        for (let i = 1; i < 16; i++) { const t = i / 16; if (Math.abs(t - 0.5) > 0.3) continue; const x = (1 - t) * (1 - t) * (cx - span * S) + 2 * (1 - t) * t * cx + t * t * (cx + span * S); const y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * ctrl + t * t * top; art += gem("round", x, y, (13 - Math.abs(t - 0.5) * 16) * S, i % 2 ? colour : accentColour, { variety: i % 2 ? variety : "diamond" }); }
      }
      const gr = (isPendant ? 85 : 78) * S;
      art += `<circle cx="${cx}" cy="${bottom + 10 * S}" r="${9 * S}" fill="none" stroke="${M}" stroke-width="${4 * S}"/>`;
      art += gem(shape === "round" && !isPendant ? "pear" : shape, cx, bottom + 19 * S + gr, gr, colour, { variety });
      if (spec.composition === "set") for (const dx of [-230, 230]) { art += gem("pear", cx + dx * S, cy + 170 * S, 42 * S, colour, { variety }); art += gem("round", cx + dx * S, cy + 112 * S, 13 * S, accentColour, { variety: "diamond" }); }
      art += shadow(bottom + 60 * S + gr * 2, 150 * S);
      break;
    }
    case "bracelet": case "tennis": case "bangle": case "chain": {
      const rx = 250 * S, ry = 105 * S, by = cy + 30 * S;
      const sw = spec.composition === "bangle" ? 30 * S : spec.composition === "chain" ? 12 * S : 8 * S;
      art += shadow(by + ry + 50 * S, rx * 1.05);
      art += `<ellipse cx="${cx}" cy="${by}" rx="${rx}" ry="${ry}" fill="none" stroke="${METALS[metal][2]}" stroke-width="${sw}" ${spec.composition === "chain" ? `stroke-dasharray="${18 * S} ${6 * S}"` : ""}/>`;
      art += `<path d="M${cx - rx} ${by} A${rx} ${ry} 0 0 0 ${cx + rx} ${by}" fill="none" stroke="${M}" stroke-width="${sw}" ${spec.composition === "chain" ? `stroke-dasharray="${18 * S} ${6 * S}"` : ""}/>`;
      if (spec.composition === "tennis") art += smallStones(arcPoints(cx, by, rx, ry, 0.05, Math.PI - 0.05, 19), 15 * S, colour, variety);
      if (spec.composition === "bracelet") { art += smallStones(arcPoints(cx, by, rx, ry, 0.5, Math.PI - 0.5, 7), 12 * S, accentColour); art += gem(shape, cx, by + ry, 44 * S, colour, { variety }); }
      if (spec.composition === "bangle") art += smallStones(arcPoints(cx, by, rx, ry, Math.PI * 0.3, Math.PI * 0.7, 5), 13 * S, colour, variety);
      break;
    }
    case "brooch": {
      art += shadow(cy + 230 * S, 200 * S);
      for (let i = 0; i < 6; i++) art += gem("marquise", cx + Math.sin((i * Math.PI) / 3) * 105 * S, cy - Math.cos((i * Math.PI) / 3) * 105 * S, 75 * S, colour, { variety, rotate: i * 60 });
      art += smallStones(arcPoints(cx, cy, 185 * S, 185 * S, 0, Math.PI * 2 * (23 / 24), 24), 10 * S, accentColour);
      art += gem("round", cx, cy, 52 * S, accentColour, { variety: spec.accent ?? "diamond" });
      break;
    }
    case "cufflinks": {
      for (const dx of [-140, 140]) {
        const x = cx + dx * S;
        art += `<rect x="${x - 85 * S}" y="${cy - 85 * S}" width="${170 * S}" height="${170 * S}" rx="${18 * S}" fill="${M}" transform="rotate(45 ${x} ${cy})"/>`;
        art += gem(shape === "round" ? "cushion" : shape, x, cy, 62 * S, colour, { variety });
      }
      art += shadow(cy + 180 * S, 260 * S);
      break;
    }
    case "loose": art += shadow(cy + 270 * S, 200 * S) + gem(shape, cx, cy, 240 * S, colour, { variety }); break;
    case "pair": art += shadow(cy + 210 * S, 280 * S) + gem(shape, cx - 150 * S, cy, 150 * S, colour, { variety }) + gem(shape, cx + 150 * S, cy, 150 * S, colour, { variety }); break;
    case "parcel": {
      art += shadow(cy + 260 * S, 260 * S);
      const pts: Pt[] = [[-150, -150], [0, -170], [150, -150], [-220, 0], [-75, -10], [75, -10], [220, 0], [-150, 150], [0, 160], [150, 150]];
      pts.forEach(([x, y], i) => (art += gem(shape, cx + x * S, cy + y * S, 62 * S, shade(colour, (i % 3) * 0.04 - 0.04), { variety })));
      break;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
<defs><radialGradient id="bg${uid}" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${bd[0]}"/><stop offset="0.6" stop-color="${bd[1]}"/><stop offset="1" stop-color="${bd[2]}"/></radialGradient>${metalDefs(metal, mid)}<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${18 * S}"/></filter></defs>
<rect width="${W}" height="${H}" fill="url(#bg${uid})"/>
${art}
</svg>`;
}

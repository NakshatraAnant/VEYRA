/**
 * Atelier manufacturability rules — shared by the 3D configurator (client) and the save/quote actions (server).
 * Only combinations the workshop can make are offered; the server re-validates every saved design.
 * Prices are an indicative guide only, never a quotation.
 */
import { GEM_SCIENCE, gemBySlug, mohsMin } from "./gem-science";

export const ATELIER = {
  category: [
    { code: "RING", label: "Ring", base: 38000 },
    { code: "PENDANT", label: "Pendant", base: 30000 },
    { code: "EARRINGS", label: "Earrings (pair)", base: 46000 },
  ],
  metal: [
    { code: "18K_YG", label: "18K Yellow Gold", colour: "#d6b25e", add: 0 },
    { code: "18K_WG", label: "18K White Gold", colour: "#dfe2e6", add: 0 },
    { code: "18K_RG", label: "18K Rose Gold", colour: "#d9a08a", add: 0 },
    { code: "PT950", label: "Platinum PT950", colour: "#e7e6e3", add: 26000 },
  ],
  stone: ["diamond", "emerald", "ruby", "sapphire", "spinel", "tourmaline", "aquamarine", "morganite", "tanzanite", "garnet", "amethyst", "peridot", "opal"].map((slug) => ({ code: slug, label: gemBySlug(slug)!.name })),
  shape: [
    { code: "ROUND", label: "Round" }, { code: "OVAL", label: "Oval" }, { code: "CUSHION", label: "Cushion" },
    { code: "EMERALD", label: "Emerald cut" }, { code: "PEAR", label: "Pear" }, { code: "CABOCHON", label: "Cabochon" },
  ],
  setting: [
    { code: "CLAW4", label: "Four-claw", add: 0 }, { code: "CLAW6", label: "Six-claw", add: 3500 },
    { code: "BEZEL", label: "Bezel", add: 6000 }, { code: "HALO", label: "Diamond halo", add: 22000 },
  ],
  carat: [{ code: "0.5", label: "0.50 ct" }, { code: "1", label: "1.00 ct" }, { code: "1.5", label: "1.50 ct" }, { code: "2", label: "2.00 ct" }],
} as const;

export type Dimension = keyof typeof ATELIER;
export type Design = Record<Dimension, string>;
export const DIMENSIONS = Object.keys(ATELIER) as Dimension[];

export const DEFAULT_DESIGN: Design = { category: "RING", metal: "18K_YG", stone: "sapphire", shape: "OVAL", setting: "CLAW4", carat: "1" };

/** Indicative per-carat guide (INR) — illustrative of relative cost, not a market price. */
const PER_CARAT: Record<string, number> = { diamond: 260000, emerald: 120000, ruby: 140000, sapphire: 110000, spinel: 90000, tourmaline: 45000, aquamarine: 30000, morganite: 22000, tanzanite: 40000, garnet: 12000, amethyst: 6000, peridot: 9000, opal: 18000 };

/** Why a given option cannot be combined with the rest of the design, or null if it can. */
export function blockReason(d: Design, dim: Dimension, code: string): string | null {
  const x = { ...d, [dim]: code } as Design;
  const g = gemBySlug(x.stone);
  if (!g) return "Unknown gemstone";
  const soft = mohsMin(g.mohs) < 7;
  if (x.shape === "CABOCHON" && x.stone === "diamond") return "Diamonds are faceted in the atelier, not cut as cabochons";
  if (x.stone === "opal" && x.shape !== "CABOCHON") return "Opal is offered as a cabochon only";
  if (x.shape === "CABOCHON" && !["BEZEL", "CLAW4"].includes(x.setting)) return "Cabochons are set in a bezel or four claws";
  if (x.setting === "CLAW6" && !["ROUND", "OVAL", "CUSHION"].includes(x.shape)) return "Six claws suit round, oval and cushion shapes";
  if (x.shape === "PEAR" && x.setting === "CLAW4") return "Pear shapes are set in a bezel or a halo to protect the point";
  if (x.category === "RING" && soft && x.setting !== "BEZEL") return `${g.name} (Mohs ${g.mohs}) is set in a protective bezel for rings`;
  if (x.category === "EARRINGS" && Number(x.carat) > 1.5) return "Earrings are made up to 1.50 ct per stone";
  if (x.setting === "HALO" && x.shape === "CABOCHON") return "A halo is not offered around cabochons";
  if (x.stone === "emerald" && x.setting === "CLAW6") return "Emeralds are set with four claws, a bezel or a halo to protect their corners";
  return null;
}

export function validateDesign(d: Partial<Design>): { ok: true; design: Design } | { ok: false; error: string } {
  for (const dim of DIMENSIONS) {
    const v = d[dim];
    if (!v || !(ATELIER[dim] as readonly { code: string }[]).some((o) => o.code === v)) return { ok: false, error: `Choose a valid ${dim}` };
  }
  const design = d as Design;
  for (const dim of DIMENSIONS) {
    const r = blockReason(design, dim, design[dim]);
    if (r) return { ok: false, error: r };
  }
  return { ok: true, design };
}

let ALL: Design[] | null = null;
/** Every manufacturable design (a few thousand), computed once. */
export function allValidDesigns(): Design[] {
  if (ALL) return ALL;
  const out: Design[] = [];
  const walk = (i: number, acc: Partial<Design>) => {
    if (i === DIMENSIONS.length) { const v = validateDesign(acc); if (v.ok) out.push({ ...v.design }); return; }
    for (const o of ATELIER[DIMENSIONS[i]] as readonly { code: string }[]) walk(i + 1, { ...acc, [DIMENSIONS[i]]: o.code });
  };
  walk(0, {});
  return (ALL = out);
}

/** The manufacturable design closest to the current one with dim = code, or null if none exists. */
export function nearestValid(d: Design, dim: Dimension, code: string): Design | null {
  let best: Design | null = null, bestScore = Infinity;
  for (const v of allValidDesigns()) {
    if (v[dim] !== code) continue;
    // Changing earlier dimensions (form, metal, stone) costs more than later ones (setting, size).
    const score = DIMENSIONS.reduce((n, k, i) => n + (v[k] !== d[k] ? 10 - i : 0), 0);
    if (score < bestScore) { best = v; bestScore = score; }
  }
  return best;
}

export function estimateMinor(d: Design) {
  const cat = ATELIER.category.find((c) => c.code === d.category)!;
  const metal = ATELIER.metal.find((m) => m.code === d.metal)!;
  const setting = ATELIER.setting.find((s) => s.code === d.setting)!;
  const ct = Number(d.carat);
  const pieces = d.category === "EARRINGS" ? 2 : 1;
  const stone = PER_CARAT[d.stone] * Math.pow(ct, 1.35) * pieces;
  return Math.round((cat.base + metal.add + setting.add + stone) / 500) * 500 * 100;
}

export function describe(d: Design) {
  const l = (dim: Dimension) => (ATELIER[dim] as readonly { code: string; label: string }[]).find((o) => o.code === d[dim])?.label ?? d[dim];
  return `${l("category")} · ${l("metal")} · ${l("carat")} ${l("shape").toLowerCase()} ${l("stone").toLowerCase()} · ${l("setting").toLowerCase()} setting`;
}

export const gemColour = (slug: string) => GEM_SCIENCE.find((g) => g.slug === slug)?.colour ?? "#cccccc";

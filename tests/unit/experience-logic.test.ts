import { describe, expect, it } from "vitest";
import { allValidDesigns, ATELIER, blockReason, DEFAULT_DESIGN, DIMENSIONS, estimateMinor, nearestValid, validateDesign, type Design } from "@/lib/atelier";
import { criticalAngle, gemBySlug, GEM_SCIENCE, meanRi } from "@/lib/gem-science";
import { refract, traceRay } from "@/lib/optics";
import { localInterpret, sanitise, costUsd } from "@/lib/ai/discover";

describe("atelier manufacturability", () => {
  it("accepts the default design", () => {
    expect(validateDesign(DEFAULT_DESIGN).ok).toBe(true);
  });
  it("rejects impossible combinations with a reason", () => {
    expect(validateDesign({ ...DEFAULT_DESIGN, stone: "diamond", shape: "CABOCHON", setting: "BEZEL" })).toMatchObject({ ok: false });
    expect(validateDesign({ ...DEFAULT_DESIGN, stone: "opal", shape: "OVAL", setting: "BEZEL" })).toMatchObject({ ok: false });
    expect(validateDesign({ ...DEFAULT_DESIGN, category: "EARRINGS", carat: "2" })).toMatchObject({ ok: false });
    expect(blockReason(DEFAULT_DESIGN, "stone", "opal")).toMatch(/cabochon/i);
  });
  it("requires a bezel for soft stones in rings", () => {
    expect(validateDesign({ ...DEFAULT_DESIGN, stone: "opal", shape: "CABOCHON", setting: "CLAW4" })).toMatchObject({ ok: false });
    expect(validateDesign({ ...DEFAULT_DESIGN, stone: "opal", shape: "CABOCHON", setting: "BEZEL" }).ok).toBe(true);
  });
  it("rejects unknown option codes", () => {
    expect(validateDesign({ ...DEFAULT_DESIGN, metal: "SILVER" }).ok).toBe(false);
  });
  it("every enumerated design is valid and every option is reachable", () => {
    const all = allValidDesigns();
    expect(all.length).toBeGreaterThan(100);
    for (const d of all.slice(0, 500)) expect(validateDesign(d).ok).toBe(true);
    for (const dim of DIMENSIONS) for (const o of ATELIER[dim] as readonly { code: string }[]) expect(all.some((d) => d[dim] === o.code)).toBe(true);
  });
  it("nearestValid returns a valid design that keeps the chosen option and changes little", () => {
    const d: Design = { ...DEFAULT_DESIGN };
    const n = nearestValid(d, "stone", "opal")!;
    expect(n.stone).toBe("opal");
    expect(validateDesign(n).ok).toBe(true);
    expect(n.category).toBe("RING");
    expect(n.metal).toBe(d.metal);
  });
  it("estimate grows with carat weight and is a whole number of paise", () => {
    const a = estimateMinor(DEFAULT_DESIGN), b = estimateMinor({ ...DEFAULT_DESIGN, carat: "2" });
    expect(b).toBeGreaterThan(a);
    expect(Number.isInteger(a)).toBe(true);
  });
});

describe("science of light", () => {
  it("critical angle of diamond is about 24.4°", () => {
    expect(criticalAngle(2.417)).toBeCloseTo(24.4, 1);
    expect(criticalAngle(meanRi(gemBySlug("quartz") ?? gemBySlug("amethyst")!))).toBeGreaterThan(38);
  });
  it("refraction follows Snell's law and returns null beyond the critical angle", () => {
    const a = (30 * Math.PI) / 180;
    const out = refract([Math.sin(a), -Math.cos(a)], [0, 1], 1 / 1.5)!;
    expect(Math.abs(out[0])).toBeCloseTo(Math.sin(a) / 1.5, 6);
    const b = (60 * Math.PI) / 180;
    expect(refract([Math.sin(b), -Math.cos(b)], [0, 1], 2.4)).toBeNull();
  });
  it("a well-cut diamond returns more light through the crown than glass-like material", () => {
    const back = (n: number) => [-0.6, -0.3, 0, 0.3, 0.6].filter((x) => traceRay(n, x, 0, 0.86).events.some((e) => e.startsWith("Exits through the crown"))).length;
    expect(back(2.417)).toBeGreaterThanOrEqual(back(1.5));
    expect(traceRay(2.417, 0.3, 0, 0.86).events.some((e) => e.includes("Total internal reflection"))).toBe(true);
  });
  it("gem data is internally consistent", () => {
    for (const g of GEM_SCIENCE) { expect(g.ri[0]).toBeLessThanOrEqual(g.ri[1]); expect(g.ri[0]).toBeGreaterThan(1.3); }
  });
});

describe("discovery interpreter", () => {
  const vocab = { categories: ["engagement-rings", "earrings", "rings"], gemstones: ["Emerald", "Sapphire"], metalColours: ["White", "Yellow"], occasions: ["Gifting", "Wedding"] };
  it("parses gemstone, category and an Indian budget", () => {
    const f = localInterpret("an emerald ring in yellow gold under 2 lakh", vocab);
    expect(f.gemstones).toEqual(["Emerald"]);
    expect(f.categories).toContain("rings");
    expect(f.maxBudgetInr).toBe(200000);
    expect(f.metalColours).toContain("Yellow");
  });
  it("understands k and crore", () => {
    expect(localInterpret("earrings under 80k", vocab).maxBudgetInr).toBe(80000);
    expect(localInterpret("something over 1 crore", vocab).minBudgetInr).toBe(10000000);
  });
  it("sanitise drops anything not in the catalogue", () => {
    const s = sanitise({ productType: "ANY", categories: ["rings", "tiaras"], gemstones: ["emerald", "Kryptonite"], metalColours: ["Purple"], occasions: [], minBudgetInr: -5, maxBudgetInr: 1e12, labGrown: "EITHER", explanation: "x".repeat(600) }, vocab);
    expect(s.categories).toEqual(["rings"]);
    expect(s.gemstones).toEqual(["Emerald"]);
    expect(s.metalColours).toEqual([]);
    expect(s.minBudgetInr).toBeNull();
    expect(s.maxBudgetInr).toBeNull();
    expect(s.explanation.length).toBe(400);
  });
  it("estimates cost from token counts and is zero for unknown models", () => {
    expect(costUsd("claude-opus-5-5", 1_000_000, 0)).toBeGreaterThan(0);
    expect(costUsd(null, 1000, 1000)).toBe(0);
  });
});

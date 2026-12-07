import { describe, expect, it } from "vitest";
import { defaultSelection, optionStates, selectionKey, validateSelection, type ConfigOption } from "@/lib/configurator";

const o = (dimension: string, code: string, extra: Partial<ConfigOption> = {}): ConfigOption => ({ dimension, code, label: code, priceDeltaMinor: 0, leadTimeDays: 0, available: true, isDefault: false, excludes: [], ...extra });
const OPTIONS = [
  o("METAL", "18K_YG", { isDefault: true }), o("METAL", "PT950", { priceDeltaMinor: 4000000, leadTimeDays: 7 }),
  o("DIAMOND_TYPE", "NATURAL", { isDefault: true }), o("DIAMOND_TYPE", "LAB", { priceDeltaMinor: -3000000 }),
  o("STONE_SHAPE", "ROUND", { isDefault: true }), o("STONE_SHAPE", "PEAR", { excludes: ["PT950"] }),
  o("RING_SIZE", "6", { isDefault: true }), o("RING_SIZE", "7"), o("RING_SIZE", "13", { available: false }),
];

describe("configurator", () => {
  it("builds a valid default selection", () => {
    const sel = defaultSelection(OPTIONS);
    expect(sel).toEqual({ METAL: "18K_YG", DIAMOND_TYPE: "NATURAL", STONE_SHAPE: "ROUND", RING_SIZE: "6" });
    expect(validateSelection(OPTIONS, sel).ok).toBe(true);
  });
  it("sums price deltas and takes the longest lead time", () => {
    const r = validateSelection(OPTIONS, { METAL: "PT950", DIAMOND_TYPE: "LAB", STONE_SHAPE: "ROUND", RING_SIZE: "7" });
    expect(r.ok).toBe(true);
    expect(r.priceDeltaMinor).toBe(1000000);
    expect(r.leadTimeDays).toBe(7);
  });
  it("rejects incompatible combinations", () => {
    const r = validateSelection(OPTIONS, { METAL: "PT950", DIAMOND_TYPE: "NATURAL", STONE_SHAPE: "PEAR", RING_SIZE: "6" });
    expect(r.ok).toBe(false);
    expect(r.errors.join(" ")).toMatch(/cannot be combined/);
  });
  it("rejects unavailable, unknown and missing options", () => {
    expect(validateSelection(OPTIONS, { METAL: "18K_YG", DIAMOND_TYPE: "NATURAL", STONE_SHAPE: "ROUND", RING_SIZE: "13" }).ok).toBe(false);
    expect(validateSelection(OPTIONS, { METAL: "GOLDISH", DIAMOND_TYPE: "NATURAL", STONE_SHAPE: "ROUND", RING_SIZE: "6" }).ok).toBe(false);
    expect(validateSelection(OPTIONS, { METAL: "18K_YG" }).ok).toBe(false);
    expect(validateSelection(OPTIONS, { ...defaultSelection(OPTIONS), HACK: "1" }).ok).toBe(false);
  });
  it("marks conflicting options as not selectable", () => {
    const states = optionStates(OPTIONS, { METAL: "PT950", DIAMOND_TYPE: "NATURAL", STONE_SHAPE: "ROUND", RING_SIZE: "6" });
    expect(states.find((s) => s.code === "PEAR")!.selectable).toBe(false);
    expect(states.find((s) => s.code === "13")!.selectable).toBe(false);
  });
  it("produces an order-independent selection key", () => {
    expect(selectionKey({ B: "2", A: "1" })).toBe(selectionKey({ A: "1", B: "2" }));
  });
});

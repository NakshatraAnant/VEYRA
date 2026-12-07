import { describe, expect, it } from "vitest";
import { computeTotals, configuredUnitMinor, DEFAULT_PRICING, lineTotal, shippingFor, tradePriceMinor } from "@/lib/pricing";

describe("pricing", () => {
  it("computes GST-inclusive totals in integer paise", () => {
    const t = computeTotals([{ unitMinor: 10300000, quantity: 1 }], "STANDARD_INSURED");
    expect(t.subtotal).toBe(10300000);
    expect(t.shipping).toBe(0); // above free-shipping threshold
    expect(t.tax).toBe(300000); // 3/103 of ₹1,03,000
    expect(t.total).toBe(10300000);
    expect(Number.isInteger(t.tax)).toBe(true);
  });
  it("adds standard shipping below the threshold and express always", () => {
    expect(shippingFor(1000000, "STANDARD_INSURED", DEFAULT_PRICING)).toBe(50000);
    expect(shippingFor(9000000, "EXPRESS_INSURED", DEFAULT_PRICING)).toBe(150000);
    expect(shippingFor(0, "STANDARD_INSURED", DEFAULT_PRICING)).toBe(0);
  });
  it("rejects store collection when disabled", () => {
    expect(() => shippingFor(100, "STORE_COLLECTION", DEFAULT_PRICING)).toThrow();
  });
  it("supports tax-exclusive configuration", () => {
    const t = computeTotals([{ unitMinor: 100000, quantity: 2 }], "EXPRESS_INSURED", { ...DEFAULT_PRICING, pricesIncludeTax: false });
    expect(t.tax).toBe(6000);
    expect(t.total).toBe(200000 + 6000 + 150000);
  });
  it("caps discounts at the subtotal", () => {
    const t = computeTotals([{ unitMinor: 50000, quantity: 1 }], "STANDARD_INSURED", DEFAULT_PRICING, 999999);
    expect(t.discount).toBe(50000);
  });
  it("validates quantities", () => {
    expect(() => lineTotal({ unitMinor: 100, quantity: 0 })).toThrow();
    expect(() => lineTotal({ unitMinor: 100, quantity: 1.5 })).toThrow();
    expect(lineTotal({ unitMinor: 100, quantity: 3 })).toBe(300);
  });
  it("applies configuration deltas and trade discount caps", () => {
    expect(configuredUnitMinor(100000, [25000, -5000])).toBe(120000);
    expect(() => configuredUnitMinor(1000, [-5000])).toThrow();
    expect(tradePriceMinor(100000, 10)).toBe(90000);
    expect(tradePriceMinor(100000, 90)).toBe(50000); // capped at 50%
    expect(tradePriceMinor(100000, -5)).toBe(100000);
  });
});

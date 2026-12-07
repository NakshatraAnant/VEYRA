import { describe, expect, it } from "vitest";
import { availabilityLabel, availableQty } from "@/lib/inventory";
import { formToObject, productSchema, tradeSchema } from "@/lib/validation";

describe("inventory availability", () => {
  it("computes available stock and labels", () => {
    expect(availableQty({ onHand: 3, reserved: 1 })).toBe(2);
    expect(availableQty({ onHand: 1, reserved: 3 })).toBe(0);
    expect(availabilityLabel("READY_STOCK", { onHand: 1, reserved: 1 }, { min: 3, max: 7 }).label).toBe("Reserved");
    expect(availabilityLabel("MADE_TO_ORDER", null, { min: 21, max: 28 }).state).toBe("made_to_order");
    expect(availabilityLabel("ONE_OF_ONE", { onHand: 1, reserved: 0 }, { min: 1, max: 2 }).label).toMatch(/One of one/);
  });
});

describe("validation", () => {
  const base = { name: "Test Ring", sku: "VEY-T-1", slug: "test-ring", type: "JEWELLERY", categoryId: "c1", price: "1000", fulfilment: "READY_STOCK", dispatchDaysMin: "3", dispatchDaysMax: "7", returnWindowDays: "15", returnable: true, featured: false, newArrival: false, highJewellery: false, bridal: false, mens: false, personalisable: false, isOneOfOne: false, isDemo: false };
  it("accepts a valid product and rejects bad SKUs, prices and ranges", () => {
    expect(productSchema.safeParse(base).success).toBe(true);
    expect(productSchema.safeParse({ ...base, sku: "bad sku" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, price: "-1" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, dispatchDaysMin: "9" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, compareAtPrice: "500" }).success).toBe(false);
  });
  it("validates GSTIN format for trade applications", () => {
    const t = { companyName: "Atelier Co", contactName: "A B", email: "a@b.co", phone: "+91 98765 43210", country: "IN", businessType: "Jeweller", requirements: "Matched pairs of sapphires for a collection", interests: [] };
    expect(tradeSchema.safeParse({ ...t, gstin: "27AAPFU0939F1ZV" }).success).toBe(true);
    expect(tradeSchema.safeParse({ ...t, gstin: "NOTAGSTIN" }).success).toBe(false);
  });
  it("collects repeated fields and checkboxes from FormData", () => {
    const fd = new FormData(); fd.append("interests", "a"); fd.append("interests", "b"); fd.append("featured", "on");
    expect(formToObject(fd, { arrays: ["interests"], booleans: ["featured", "bridal"] })).toEqual({ interests: ["a", "b"], featured: true, bridal: false });
  });
});

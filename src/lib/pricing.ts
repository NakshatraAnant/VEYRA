// Pure pricing functions — all arithmetic in integer minor units (paise).

export type DeliveryOption = "STANDARD_INSURED" | "EXPRESS_INSURED" | "STORE_COLLECTION";

export interface PricingConfig {
  pricesIncludeTax: boolean;
  taxRatePercent: number; // e.g. 3 for 3%
  taxLabel: string;
  freeShippingThresholdMinor: number;
  standardShippingMinor: number;
  expressShippingMinor: number;
  storeCollectionEnabled: boolean;
}

export const DEFAULT_PRICING: PricingConfig = {
  pricesIncludeTax: true,
  taxRatePercent: 3,
  taxLabel: "GST (included)",
  freeShippingThresholdMinor: 2500000, // ₹25,000
  standardShippingMinor: 50000, // ₹500
  expressShippingMinor: 150000, // ₹1,500
  storeCollectionEnabled: false,
};

export interface PriceLine { unitMinor: number; quantity: number }

export function lineTotal(l: PriceLine) {
  if (!Number.isInteger(l.quantity) || l.quantity < 1) throw new Error("Quantity must be a positive integer");
  return l.unitMinor * l.quantity;
}

export function shippingFor(subtotalMinor: number, delivery: DeliveryOption, cfg: PricingConfig) {
  if (subtotalMinor === 0) return 0;
  if (delivery === "STORE_COLLECTION") {
    if (!cfg.storeCollectionEnabled) throw new Error("Store collection is not available");
    return 0;
  }
  if (delivery === "EXPRESS_INSURED") return cfg.expressShippingMinor;
  return subtotalMinor >= cfg.freeShippingThresholdMinor ? 0 : cfg.standardShippingMinor;
}

export function computeTotals(lines: PriceLine[], delivery: DeliveryOption, cfg: PricingConfig = DEFAULT_PRICING, discountMinor = 0) {
  const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0);
  const discount = Math.min(Math.max(0, discountMinor), subtotal);
  const taxable = subtotal - discount;
  const shipping = shippingFor(subtotal, delivery, cfg);
  let tax: number;
  let total: number;
  if (cfg.pricesIncludeTax) {
    tax = Math.round((taxable * cfg.taxRatePercent) / (100 + cfg.taxRatePercent));
    total = taxable + shipping;
  } else {
    tax = Math.round((taxable * cfg.taxRatePercent) / 100);
    total = taxable + tax + shipping;
  }
  return { subtotal, discount, tax, shipping, total, taxIncluded: cfg.pricesIncludeTax };
}

/** Unit price for a configured product: base price + selected option deltas. */
export function configuredUnitMinor(baseMinor: number, deltasMinor: number[]) {
  const v = deltasMinor.reduce((s, d) => s + d, baseMinor);
  if (v < 0) throw new Error("Configured price cannot be negative");
  return v;
}

export function tradePriceMinor(unitMinor: number, discountPercent: number) {
  const pct = Math.min(Math.max(discountPercent, 0), 50);
  return Math.round(unitMinor * (1 - pct / 100));
}

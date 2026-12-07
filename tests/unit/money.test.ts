import { describe, expect, it } from "vitest";
import { convertFromINR, formatMoney, fromMinor, toMinor } from "@/lib/money";

describe("money", () => {
  it("converts decimals to minor units without float drift", () => {
    expect(toMinor("0.1")).toBe(10);
    expect(toMinor("1234.56")).toBe(123456);
    expect(toMinor(19.99)).toBe(1999);
    expect(toMinor("-5.5")).toBe(-550);
    expect(toMinor(null)).toBe(0);
    expect(fromMinor(123456)).toBe(1234.56);
  });
  it("formats INR with Indian grouping", () => {
    expect(formatMoney(125000)).toBe("₹1,25,000");
    expect(formatMoney("1999.5", "INR", { decimals: true })).toBe("₹1,999.50");
  });
  it("converts for display using indicative rates", () => {
    expect(convertFromINR(100000, 0.012)).toBe(1200);
  });
});

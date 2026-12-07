import { describe, expect, it } from "vitest";
import { can, isStaff, PERMISSIONS } from "@/lib/rbac";

describe("RBAC", () => {
  it("grants super admin every permission and customers none", () => {
    for (const p of PERMISSIONS) { expect(can("SUPER_ADMIN", p)).toBe(true); expect(can("CUSTOMER", p)).toBe(false); }
  });
  it("restricts supplier bank details to super admin and finance", () => {
    const allowed = (["SUPER_ADMIN", "PRODUCT_MANAGER", "INVENTORY_MANAGER", "ORDER_MANAGER", "CONCIERGE", "TRADE_MANAGER", "CONTENT_MANAGER", "FINANCE_VIEWER"] as const).filter((r) => can(r, "suppliers.bank"));
    expect(allowed.sort()).toEqual(["FINANCE_VIEWER", "SUPER_ADMIN"]);
  });
  it("hides internal costs from roles that should not see them", () => {
    expect(can("CONCIERGE", "costs.view")).toBe(false);
    expect(can("CONTENT_MANAGER", "costs.view")).toBe(false);
    expect(can("ORDER_MANAGER", "costs.view")).toBe(false);
    expect(can("PRODUCT_MANAGER", "costs.view")).toBe(true);
  });
  it("keeps role boundaries", () => {
    expect(can("CONTENT_MANAGER", "orders.edit")).toBe(false);
    expect(can("FINANCE_VIEWER", "products.edit")).toBe(false);
    expect(can("CONCIERGE", "users.manage")).toBe(false);
    expect(can("ORDER_MANAGER", "refunds.manage")).toBe(true);
    expect(can(null, "dashboard.view")).toBe(false);
    expect(isStaff("CUSTOMER")).toBe(false);
    expect(isStaff("CONCIERGE")).toBe(true);
  });
});

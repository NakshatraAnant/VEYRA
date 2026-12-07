import type { Role } from "@prisma/client";

export const PERMISSIONS = [
  "dashboard.view",
  "products.view", "products.edit", "products.publish",
  "inventory.view", "inventory.edit",
  "orders.view", "orders.edit", "refunds.manage",
  "suppliers.view", "suppliers.edit", "suppliers.bank",
  "enquiries.view", "enquiries.edit",
  "trade.view", "trade.edit",
  "content.edit",
  "finance.view", "costs.view",
  "users.manage", "settings.edit", "audit.view",
  "experience.edit", "members.manage", "insights.view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const MATRIX: Record<Role, Permission[]> = {
  CUSTOMER: [],
  SUPER_ADMIN: [...PERMISSIONS],
  PRODUCT_MANAGER: ["dashboard.view", "products.view", "products.edit", "products.publish", "inventory.view", "suppliers.view", "costs.view", "content.edit", "experience.edit", "insights.view"],
  INVENTORY_MANAGER: ["dashboard.view", "products.view", "inventory.view", "inventory.edit", "suppliers.view", "orders.view"],
  ORDER_MANAGER: ["dashboard.view", "orders.view", "orders.edit", "refunds.manage", "inventory.view", "products.view", "enquiries.view", "insights.view"],
  CONCIERGE: ["dashboard.view", "enquiries.view", "enquiries.edit", "products.view", "orders.view", "members.manage"],
  TRADE_MANAGER: ["dashboard.view", "trade.view", "trade.edit", "enquiries.view", "enquiries.edit", "products.view", "suppliers.view"],
  CONTENT_MANAGER: ["dashboard.view", "content.edit", "products.view", "experience.edit"],
  FINANCE_VIEWER: ["dashboard.view", "finance.view", "costs.view", "orders.view", "suppliers.view", "suppliers.bank", "insights.view"],
};

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer", SUPER_ADMIN: "Super Admin", PRODUCT_MANAGER: "Product Manager", INVENTORY_MANAGER: "Inventory Manager",
  ORDER_MANAGER: "Order Manager", CONCIERGE: "Concierge", TRADE_MANAGER: "Trade Manager", CONTENT_MANAGER: "Content Manager", FINANCE_VIEWER: "Finance Viewer",
};

export function can(role: Role | undefined | null, p: Permission) {
  if (!role) return false;
  return MATRIX[role].includes(p);
}
export const isStaff = (role?: Role | null) => !!role && role !== "CUSTOMER";

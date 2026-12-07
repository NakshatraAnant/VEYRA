import type { OrderStatus, BespokeStatus } from "@prisma/client";

/** Allowed manual/system order transitions. Payment confirmation is only set by verified payment events. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["PAYMENT_CONFIRMED", "CANCELLED"],
  PAYMENT_CONFIRMED: ["PROCESSING", "AWAITING_PROCUREMENT", "MANUFACTURING", "CANCELLED"],
  PROCESSING: ["AWAITING_PROCUREMENT", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "CANCELLED"],
  AWAITING_PROCUREMENT: ["MANUFACTURING", "QUALITY_INSPECTION", "CANCELLED"],
  MANUFACTURING: ["QUALITY_INSPECTION", "CANCELLED"],
  QUALITY_INSPECTION: ["READY_FOR_DISPATCH", "MANUFACTURING"],
  READY_FOR_DISPATCH: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  CANCELLED: ["REFUND_PROCESSING"],
  RETURN_REQUESTED: ["RETURNED", "DELIVERED"],
  RETURNED: ["REFUND_PROCESSING"],
  REFUND_PROCESSING: ["REFUNDED"],
  REFUNDED: [],
};

/** Statuses an admin may set by hand. PAYMENT_CONFIRMED requires a verified provider event (or explicit demo-mode confirmation in development). */
export function canTransitionOrder(from: OrderStatus, to: OrderStatus, opts: { manual?: boolean } = {}) {
  if (opts.manual && to === "PAYMENT_CONFIRMED") return false;
  return ORDER_TRANSITIONS[from].includes(to);
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Pending Payment", PAYMENT_CONFIRMED: "Payment Confirmed", PROCESSING: "Processing", AWAITING_PROCUREMENT: "Awaiting Procurement",
  MANUFACTURING: "Manufacturing", QUALITY_INSPECTION: "Quality Inspection", READY_FOR_DISPATCH: "Ready for Dispatch", SHIPPED: "Shipped",
  DELIVERED: "Delivered", CANCELLED: "Cancelled", RETURN_REQUESTED: "Return Requested", RETURNED: "Returned", REFUND_PROCESSING: "Refund Processing", REFUNDED: "Refunded",
};

export const BESPOKE_FLOW: BespokeStatus[] = [
  "NEW", "UNDER_REVIEW", "CONSULTATION_SCHEDULED", "DESIGN_IN_PROGRESS", "QUOTATION_SENT", "AWAITING_APPROVAL",
  "APPROVED", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "DELIVERED", "CLOSED",
];

/**
 * Bespoke projects move forward along the flow (skipping allowed before approval, e.g. straight to design),
 * may step back one stage, and can be cancelled before delivery.
 * Manufacturing can never start unless the customer's approval has been recorded.
 */
export function canTransitionBespoke(from: BespokeStatus, to: BespokeStatus, ctx: { approvalRecorded: boolean; qcPassed?: boolean }) {
  if (from === to) return false;
  if (from === "CANCELLED" || from === "CLOSED") return false;
  if (to === "CANCELLED") return !["DELIVERED"].includes(from);
  const fi = BESPOKE_FLOW.indexOf(from);
  const ti = BESPOKE_FLOW.indexOf(to);
  if (ti < 0 || fi < 0) return false;
  const approvalIdx = BESPOKE_FLOW.indexOf("APPROVED");
  if (ti >= approvalIdx && !ctx.approvalRecorded) return false;
  if (ti >= BESPOKE_FLOW.indexOf("READY_FOR_DISPATCH") && !ctx.qcPassed) return false;
  if (ti === fi - 1) return true;
  if (ti < fi) return false;
  // beyond approval, stages must be sequential
  if (fi >= approvalIdx - 1 && ti > fi + 1) return false;
  return true;
}

export const human = (s: string) => s.toLowerCase().split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

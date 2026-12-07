import { describe, expect, it } from "vitest";
import { canTransitionBespoke, canTransitionOrder, ORDER_STATUS_LABEL } from "@/lib/status";

describe("order status rules", () => {
  it("never allows manual payment confirmation", () => {
    expect(canTransitionOrder("PENDING_PAYMENT", "PAYMENT_CONFIRMED", { manual: true })).toBe(false);
    expect(canTransitionOrder("PENDING_PAYMENT", "PAYMENT_CONFIRMED")).toBe(true);
  });
  it("enforces the fulfilment sequence", () => {
    expect(canTransitionOrder("PAYMENT_CONFIRMED", "SHIPPED", { manual: true })).toBe(false);
    expect(canTransitionOrder("READY_FOR_DISPATCH", "SHIPPED", { manual: true })).toBe(true);
    expect(canTransitionOrder("SHIPPED", "DELIVERED", { manual: true })).toBe(true);
    expect(canTransitionOrder("DELIVERED", "CANCELLED", { manual: true })).toBe(false);
    expect(canTransitionOrder("REFUNDED", "PROCESSING", { manual: true })).toBe(false);
  });
  it("labels all 14 statuses", () => {
    expect(Object.keys(ORDER_STATUS_LABEL)).toHaveLength(14);
  });
});

describe("bespoke workflow rules", () => {
  it("blocks approval and manufacturing without recorded customer approval", () => {
    expect(canTransitionBespoke("AWAITING_APPROVAL", "APPROVED", { approvalRecorded: false })).toBe(false);
    expect(canTransitionBespoke("AWAITING_APPROVAL", "APPROVED", { approvalRecorded: true })).toBe(true);
    expect(canTransitionBespoke("DESIGN_IN_PROGRESS", "MANUFACTURING", { approvalRecorded: false })).toBe(false);
  });
  it("requires sequential stages after approval and QC before dispatch", () => {
    expect(canTransitionBespoke("APPROVED", "QUALITY_INSPECTION", { approvalRecorded: true })).toBe(false);
    expect(canTransitionBespoke("APPROVED", "MANUFACTURING", { approvalRecorded: true })).toBe(true);
    expect(canTransitionBespoke("QUALITY_INSPECTION", "READY_FOR_DISPATCH", { approvalRecorded: true, qcPassed: false })).toBe(false);
    expect(canTransitionBespoke("QUALITY_INSPECTION", "READY_FOR_DISPATCH", { approvalRecorded: true, qcPassed: true })).toBe(true);
  });
  it("allows skipping ahead before approval, one step back, and cancellation", () => {
    expect(canTransitionBespoke("NEW", "DESIGN_IN_PROGRESS", { approvalRecorded: false })).toBe(true);
    expect(canTransitionBespoke("DESIGN_IN_PROGRESS", "CONSULTATION_SCHEDULED", { approvalRecorded: false })).toBe(true);
    expect(canTransitionBespoke("DESIGN_IN_PROGRESS", "NEW", { approvalRecorded: false })).toBe(false);
    expect(canTransitionBespoke("MANUFACTURING", "CANCELLED", { approvalRecorded: true })).toBe(true);
    expect(canTransitionBespoke("DELIVERED", "CANCELLED", { approvalRecorded: true, qcPassed: true })).toBe(false);
    expect(canTransitionBespoke("CLOSED", "NEW", { approvalRecorded: true })).toBe(false);
  });
});

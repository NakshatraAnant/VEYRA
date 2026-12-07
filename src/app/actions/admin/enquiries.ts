"use server";
import { revalidatePath } from "next/cache";
import type { BespokeStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { act, bool, fileOf, num, str } from "@/lib/admin";
import { audit, logActivity } from "@/lib/audit";
import { canTransitionBespoke, human } from "@/lib/status";
import { nextRef } from "@/lib/refs";
import { saveUpload } from "@/lib/storage";
import { notifyCustomer, sendEmail } from "@/lib/notify";
import { randomToken, sha256 } from "@/lib/crypto";
import { hashPassword } from "@/lib/auth";
import { env } from "@/lib/env";
import type { FormState } from "@/lib/validation";

export type EnquiryKind = "bespoke" | "sourcing" | "concierge" | "appointment" | "trade";
const ENTITY: Record<EnquiryKind, string> = { bespoke: "BESPOKE", sourcing: "SOURCING", concierge: "CONCIERGE", appointment: "APPOINTMENT", trade: "TRADE" };
const STATUSES: Record<EnquiryKind, string[]> = {
  bespoke: ["NEW", "UNDER_REVIEW", "CONSULTATION_SCHEDULED", "DESIGN_IN_PROGRESS", "QUOTATION_SENT", "AWAITING_APPROVAL", "APPROVED", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "DELIVERED", "CLOSED", "CANCELLED"],
  sourcing: ["NEW", "UNDER_REVIEW", "SOURCING", "OPTIONS_PROPOSED", "QUOTATION_SENT", "CUSTOMER_ACCEPTED", "CUSTOMER_DECLINED", "PROCURING", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED"],
  concierge: ["NEW", "IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED", "CLOSED"],
  appointment: ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"],
  trade: ["SUBMITTED", "UNDER_REVIEW"],
};

/* eslint-disable @typescript-eslint/no-explicit-any */
function model(kind: EnquiryKind): any {
  return { bespoke: prisma.bespokeProject, sourcing: prisma.sourcingRequest, concierge: prisma.conciergeEnquiry, appointment: prisma.appointment, trade: prisma.tradeApplication }[kind];
}

export async function updateEnquiry(kind: EnquiryKind, id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act(kind === "trade" ? "trade.edit" : "enquiries.edit", async (user) => {
    const rec = await model(kind).findUnique({ where: { id } });
    if (!rec) throw new Error("Record not found");
    const data: Record<string, unknown> = {};
    const msgs: string[] = [];
    const status = str(fd, "status", 40);
    if (status && status !== rec.status) {
      if (!STATUSES[kind].includes(status)) return { ok: false, error: "Invalid status" };
      if (kind === "bespoke" && !canTransitionBespoke(rec.status as BespokeStatus, status as BespokeStatus, { approvalRecorded: !!rec.approvalRecordedAt, qcPassed: !!rec.qcPassedAt })) {
        const why = ["APPROVED", "MANUFACTURING"].includes(status) && !rec.approvalRecordedAt ? " — record the customer's approval first" : ["READY_FOR_DISPATCH", "DELIVERED", "CLOSED"].includes(status) && !rec.qcPassedAt ? " — record quality inspection first" : "";
        return { ok: false, error: `Cannot move from ${human(rec.status)} to ${human(status)}${why}` };
      }
      data.status = status; msgs.push(`Status: ${human(rec.status)} → ${human(status)}`);
    }
    const assignee = fd.has("assignedToId") ? str(fd, "assignedToId", 40) : undefined;
    if (assignee !== undefined && assignee !== rec.assignedToId) {
      if (assignee) { const s = await prisma.user.findFirst({ where: { id: assignee, role: { not: "CUSTOMER" }, isActive: true } }); if (!s) return { ok: false, error: "Assignee must be an active staff member" }; msgs.push(`Assigned to ${s.name}`); }
      else msgs.push("Unassigned");
      data.assignedToId = assignee;
    }
    if (fd.has("followUpAt")) { const f = str(fd, "followUpAt", 30); data.followUpAt = f ? new Date(f) : null; }
    if (kind === "bespoke" && fd.has("consultationAt")) { const c = str(fd, "consultationAt", 30); data.consultationAt = c ? new Date(c) : null; }
    if (Object.keys(data).length) await model(kind).update({ where: { id }, data });
    const note = str(fd, "note", 4000);
    for (const m of msgs) await logActivity(ENTITY[kind], id, m, user.id, "STATUS");
    if (note) await logActivity(ENTITY[kind], id, note, user.id, "NOTE");
    if (data.status && bool(fd, "notifyCustomer")) {
      await notifyCustomer(rec.userId, `${rec.ref}: ${human(String(data.status))}`, `Your ${kind} request has been updated.`, "/account/enquiries");
      await sendEmail(rec.email, `VEYRA — update on ${rec.ref}`, `Your ${kind} request ${rec.ref} is now: ${human(String(data.status))}.`);
    }
    await audit(user.id, `${kind}.update`, ENTITY[kind], id, { ...data, note: !!note } as never);
    revalidatePath(`/admin/enquiries/${kind}/${id}`); revalidatePath("/admin/enquiries");
    return { ok: true, message: "Updated" };
  });
}

export async function recordBespokeApproval(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("enquiries.edit", async (user) => {
    const note = str(fd, "approvalNote", 1000);
    if (!note) return { ok: false, error: "Describe how approval was given (e.g. signed quotation, email date)" };
    await prisma.bespokeProject.update({ where: { id }, data: { approvalRecordedAt: new Date(), approvalNote: note } });
    await logActivity("BESPOKE", id, `Customer approval recorded: ${note}`, user.id, "STATUS");
    await audit(user.id, "bespoke.approval", "BESPOKE", id);
    revalidatePath(`/admin/enquiries/bespoke/${id}`);
    return { ok: true, message: "Approval recorded" };
  });
}

export async function recordBespokeQc(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("enquiries.edit", async (user) => {
    const notes = str(fd, "qcNotes", 2000);
    if (!notes) return { ok: false, error: "Add quality-inspection notes" };
    const p = await prisma.bespokeProject.findUnique({ where: { id } });
    if (!p?.approvalRecordedAt) return { ok: false, error: "QC cannot be recorded before approval" };
    await prisma.bespokeProject.update({ where: { id }, data: { qcPassedAt: new Date(), qcNotes: notes } });
    await logActivity("BESPOKE", id, `Quality inspection passed: ${notes}`, user.id, "STATUS");
    await audit(user.id, "bespoke.qc", "BESPOKE", id);
    revalidatePath(`/admin/enquiries/bespoke/${id}`);
    return { ok: true, message: "QC recorded" };
  });
}

export async function uploadBespokeFile(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("enquiries.edit", async (user) => {
    const f = fileOf(fd, "file");
    if (!f) return { ok: false, error: "Choose a file" };
    const { url } = await saveUpload(f, f.type === "application/pdf" ? "document" : "image", "bespoke");
    await prisma.bespokeFile.create({ data: { projectId: id, kind: str(fd, "kind", 20) ?? "PROPOSAL", name: f.name.slice(0, 120), url } });
    await logActivity("BESPOKE", id, `File uploaded: ${f.name}`, user.id, "SYSTEM");
    revalidatePath(`/admin/enquiries/bespoke/${id}`);
    return { ok: true, message: "File uploaded" };
  });
}

export async function createQuotation(entityType: "BESPOKE" | "SOURCING" | "TRADE", entityId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act(entityType === "TRADE" ? "trade.edit" : "enquiries.edit", async (user) => {
    const title = str(fd, "title", 160); const amount = num(fd, "amount");
    if (!title || !amount || amount <= 0) return { ok: false, error: "Title and a positive amount are required" };
    const send = bool(fd, "send");
    const ref = await nextRef("QUO");
    const validUntil = str(fd, "validUntil", 30);
    await prisma.quotation.create({ data: { ref, entityType, entityId, title, amount, validUntil: validUntil ? new Date(validUntil) : null, notes: str(fd, "notes", 2000), status: send ? "SENT" : "DRAFT", createdById: user.id } });
    let email: string | null = null; let userId: string | null = null; let label = "";
    if (entityType === "BESPOKE") {
      const p = await prisma.bespokeProject.findUniqueOrThrow({ where: { id: entityId } });
      email = p.email; userId = p.userId; label = p.ref;
      if (send && canTransitionBespoke(p.status, "QUOTATION_SENT", { approvalRecorded: !!p.approvalRecordedAt })) await prisma.bespokeProject.update({ where: { id: entityId }, data: { status: "QUOTATION_SENT" } });
    } else if (entityType === "SOURCING") {
      const s = await prisma.sourcingRequest.findUniqueOrThrow({ where: { id: entityId } });
      email = s.email; userId = s.userId; label = s.ref;
      if (send) await prisma.sourcingRequest.update({ where: { id: entityId }, data: { status: "QUOTATION_SENT" } });
    } else {
      const r = await prisma.tradeRequirement.findUniqueOrThrow({ where: { id: entityId }, include: { account: { include: { user: true } } } });
      email = r.account.user.email; userId = r.account.userId; label = r.ref;
      if (send) await prisma.tradeRequirement.update({ where: { id: entityId }, data: { status: "QUOTED" } });
    }
    await logActivity(entityType, entityId, `Quotation ${ref} ${send ? "sent" : "drafted"} (₹${amount.toLocaleString("en-IN")})`, user.id, "STATUS");
    if (send && email) {
      await sendEmail(email, `VEYRA quotation ${ref} for ${label}`, `Please review quotation ${ref} (${title}) in your VEYRA account: ${env.appUrl}/account/${entityType === "TRADE" ? "trade" : "enquiries"}`);
      await notifyCustomer(userId, `Quotation ${ref} ready`, title, entityType === "TRADE" ? "/account/trade" : "/account/enquiries");
    }
    await audit(user.id, "quotation.create", entityType, entityId, { ref, amount, send });
    revalidatePath("/admin/enquiries");
    return { ok: true, message: `Quotation ${ref} ${send ? "sent" : "saved as draft"}` };
  });
}

export async function sendQuotation(id: string) {
  await act("enquiries.edit", async (user) => {
    const q = await prisma.quotation.update({ where: { id }, data: { status: "SENT" } });
    await logActivity(q.entityType, q.entityId, `Quotation ${q.ref} sent`, user.id, "STATUS");
    revalidatePath("/admin/enquiries");
  });
}

export async function addSourcingOption(requestId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("enquiries.edit", async (user) => {
    const description = str(fd, "description", 600);
    if (!description) return { ok: false, error: "Describe the stone (variety, weight, dimensions, treatment basis)" };
    await prisma.sourcingOption.create({ data: { requestId, description, supplierId: str(fd, "supplierId", 40), costPrice: num(fd, "costPrice"), proposedPrice: num(fd, "proposedPrice") } });
    const r = await prisma.sourcingRequest.findUnique({ where: { id: requestId } });
    if (r && ["NEW", "UNDER_REVIEW", "SOURCING"].includes(r.status) && bool(fd, "markProposed")) await prisma.sourcingRequest.update({ where: { id: requestId }, data: { status: "OPTIONS_PROPOSED" } });
    await logActivity("SOURCING", requestId, `Option added: ${description.slice(0, 80)}`, user.id, "SYSTEM");
    revalidatePath(`/admin/enquiries/sourcing/${requestId}`);
    return { ok: true, message: "Option added" };
  });
}

export async function setSourcingOptionStatus(optionId: string, status: "SELECTED" | "REJECTED" | "PROPOSED") {
  await act("enquiries.edit", async (user) => {
    const o = await prisma.sourcingOption.update({ where: { id: optionId }, data: { status } });
    await logActivity("SOURCING", o.requestId, `Option ${status.toLowerCase()}: ${o.description.slice(0, 60)}`, user.id, "SYSTEM");
    revalidatePath(`/admin/enquiries/sourcing/${o.requestId}`);
  });
}

export async function recordSourcingDecision(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("enquiries.edit", async (user) => {
    const decision = str(fd, "customerDecision", 500);
    if (!decision) return { ok: false, error: "Record the customer's decision" };
    await prisma.sourcingRequest.update({ where: { id }, data: { customerDecision: decision } });
    await logActivity("SOURCING", id, `Customer decision: ${decision}`, user.id, "STATUS");
    revalidatePath(`/admin/enquiries/sourcing/${id}`);
    return { ok: true, message: "Decision recorded" };
  });
}

/** Approve or reject a trade application. Approval links (or creates) a user and opens a TradeAccount. */
export async function decideTrade(appId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("trade.edit", async (user) => {
    const decision = str(fd, "decision", 20);
    const app = await prisma.tradeApplication.findUnique({ where: { id: appId }, include: { account: true } });
    if (!app) throw new Error("Application not found");
    if (app.status === "APPROVED" || app.status === "REJECTED") return { ok: false, error: `Already ${app.status.toLowerCase()}` };
    const notes = str(fd, "reviewNotes", 2000);
    if (decision === "REJECTED") {
      await prisma.tradeApplication.update({ where: { id: appId }, data: { status: "REJECTED", reviewNotes: notes } });
      await sendEmail(app.email, `VEYRA Trade — application ${app.ref}`, "Thank you for your interest. We are unable to open a trade account at this time.");
      await logActivity("TRADE", appId, "Application rejected", user.id, "STATUS");
      await audit(user.id, "trade.reject", "TRADE", appId);
      revalidatePath("/admin/trade");
      return { ok: true, message: "Application rejected" };
    }
    if (decision !== "APPROVED") return { ok: false, error: "Choose approve or reject" };
    const discount = num(fd, "discountPercent") ?? 0;
    if (discount < 0 || discount > 50) return { ok: false, error: "Trade discount must be between 0 and 50%" };
    if (!bool(fd, "verifiedBusiness")) return { ok: false, error: "Confirm that business details (e.g. GSTIN) were checked before approval" };
    let account = await prisma.user.findUnique({ where: { email: app.email } });
    let setupLink: string | null = null;
    if (!account) {
      account = await prisma.user.create({ data: { email: app.email, name: app.contactName, phone: app.phone, passwordHash: await hashPassword(randomToken(24)), profile: { create: {} } } });
      const token = randomToken();
      await prisma.passwordResetToken.create({ data: { id: sha256(token), userId: account.id, expiresAt: new Date(Date.now() + 7 * 864e5) } });
      setupLink = `${env.appUrl}/account/reset-password?token=${token}`;
    }
    await prisma.$transaction([
      prisma.tradeApplication.update({ where: { id: appId }, data: { status: "APPROVED", reviewNotes: notes, userId: account.id } }),
      prisma.tradeAccount.upsert({ where: { userId: account.id }, create: { userId: account.id, applicationId: appId, discountPercent: discount, tier: str(fd, "tier", 20) ?? "STANDARD" }, update: { applicationId: appId, discountPercent: discount, status: "ACTIVE" } }),
    ]);
    await sendEmail(app.email, `VEYRA Trade — welcome (${app.ref})`, `Your trade account is approved.${setupLink ? ` Set your password (link valid 7 days): ${setupLink}` : ` Sign in at ${env.appUrl}/account/login`}`);
    await notifyCustomer(account.id, "Trade account approved", `Trade pricing of ${discount}% now applies when signed in.`, "/account/trade");
    await logActivity("TRADE", appId, `Approved — ${discount}% trade discount`, user.id, "STATUS");
    await audit(user.id, "trade.approve", "TRADE", appId, { discount, createdUser: !!setupLink });
    revalidatePath("/admin/trade");
    return { ok: true, message: `Approved. ${setupLink ? "A password set-up link was emailed (see Admin › Messages in development)." : "Linked to existing account."}` };
  });
}

export async function updateTradeAccount(accountId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("trade.edit", async (user) => {
    const discount = num(fd, "discountPercent");
    if (discount == null || discount < 0 || discount > 50) return { ok: false, error: "Discount must be 0–50%" };
    await prisma.tradeAccount.update({ where: { id: accountId }, data: { discountPercent: discount, tier: str(fd, "tier", 20) ?? "STANDARD", status: str(fd, "status", 20) === "SUSPENDED" ? "SUSPENDED" : "ACTIVE" } });
    await audit(user.id, "trade.account.update", "TradeAccount", accountId, { discount });
    revalidatePath("/admin/trade");
    return { ok: true, message: "Trade account updated" };
  });
}

export async function updateTradeRequirement(reqId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("trade.edit", async (user) => {
    const status = str(fd, "status", 20);
    if (!status || !["NEW", "IN_PROGRESS", "QUOTED", "ORDERED", "FULFILLED", "CLOSED"].includes(status)) return { ok: false, error: "Invalid status" };
    const r = await prisma.tradeRequirement.update({ where: { id: reqId }, data: { status }, include: { account: true } });
    await notifyCustomer(r.account.userId, `Trade requirement ${r.ref}`, `Status: ${human(status)}`, "/account/trade");
    await audit(user.id, "trade.requirement", "TradeRequirement", reqId, { status });
    revalidatePath("/admin/trade");
    return { ok: true, message: "Requirement updated" };
  });
}

/** Record an offline trade order (purchase order / invoice) against an accepted trade quotation. Amounts are what the business entered — not a payment confirmation. */
export async function recordTradeOrder(reqId: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("trade.edit", async (user) => {
    const poNumber = str(fd, "poNumber", 60);
    const invoiceRef = str(fd, "invoiceRef", 60);
    const quotationId = str(fd, "quotationId", 40);
    if (!poNumber) return { ok: false, error: "Customer PO / order reference is required" };
    const r = await prisma.tradeRequirement.findUnique({ where: { id: reqId }, include: { account: true } });
    if (!r) return { ok: false, error: "Requirement not found" };
    const q = quotationId ? await prisma.quotation.findFirst({ where: { id: quotationId, entityType: "TRADE", entityId: reqId } }) : null;
    if (!q || q.status !== "ACCEPTED") return { ok: false, error: "A trade order can only be recorded against an accepted quotation" };
    await prisma.$transaction([
      prisma.tradeRequirement.update({ where: { id: reqId }, data: { status: "ORDERED" } }),
      prisma.activity.create({ data: { entityType: "TRADE", entityId: reqId, kind: "STATUS", message: `Trade order recorded · PO ${poNumber}${invoiceRef ? ` · invoice ${invoiceRef}` : ""} · quotation ${q.ref} (${q.currency} ${q.amount.toString()})`, actorId: user.id } }),
    ]);
    await notifyCustomer(r.account.userId, `Trade order recorded for ${r.ref}`, `We have recorded your order (PO ${poNumber}).`, "/account/trade");
    await audit(user.id, "trade.order.record", "TradeRequirement", reqId, { poNumber, invoiceRef, quotation: q.ref });
    revalidatePath("/admin/trade");
    return { ok: true, message: "Trade order recorded" };
  });
}

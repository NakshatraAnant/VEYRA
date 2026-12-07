"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentUser, requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { nextRef } from "@/lib/refs";
import { saveUpload } from "@/lib/storage";
import { notifyStaff, pushToCrm, sendEmail } from "@/lib/notify";
import { audit, logActivity } from "@/lib/audit";
import { appointmentSchema, bespokeSchema, conciergeSchema, formToObject, sourcingSchema, tradeSchema, zodErrors, type FormState } from "@/lib/validation";

async function guard(kind: string) {
  const ip = await clientIp();
  return rateLimit(`enquiry:${kind}:${ip}`, 6, 10 * 60_000).ok;
}
const files = (fd: FormData, key: string) => fd.getAll(key).filter((f): f is File => f instanceof File && f.size > 0);

async function acknowledge(email: string, ref: string, what: string) {
  await sendEmail(email, `VEYRA — we have received your ${what} (${ref})`, `Thank you. Your ${what} reference is ${ref}. A member of the VEYRA team will be in touch. You can track progress in your account if you are signed in.`);
}

export async function submitBespoke(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await guard("bespoke"))) return { ok: false, error: "Too many submissions. Please try again shortly." };
  if (fd.get("company")) return { ok: true, ref: "—" }; // honeypot
  const parsed = bespokeSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const refs = files(fd, "references").slice(0, 5);
  const uploaded: { url: string; name: string }[] = [];
  try {
    for (const f of refs) uploaded.push({ url: (await saveUpload(f, "image", "bespoke")).url, name: f.name.slice(0, 100) });
  } catch (e) {
    return { ok: false, error: `Reference image: ${(e as Error).message}` };
  }
  const user = await getCurrentUser();
  const ref = await nextRef("BSP");
  const p = await prisma.bespokeProject.create({ data: { ...parsed.data, ref, userId: user?.id, files: { create: uploaded.map((u) => ({ ...u, kind: "REFERENCE" })) } } });
  await logActivity("BESPOKE", p.id, "Enquiry submitted by customer", user?.id, "SYSTEM");
  await notifyStaff(`New bespoke enquiry ${ref}`, `${p.name} — ${p.category}`);
  await acknowledge(p.email, ref, "bespoke enquiry");
  await pushToCrm("bespoke.created", { ref, category: p.category });
  return { ok: true, ref, message: "Thank you — your bespoke enquiry has been received." };
}

export async function submitSourcing(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await guard("sourcing"))) return { ok: false, error: "Too many submissions. Please try again shortly." };
  if (fd.get("company_hp")) return { ok: true, ref: "—" };
  const parsed = sourcingSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const d = parsed.data;
  if (d.caratMin && d.caratMax && d.caratMin > d.caratMax) return { ok: false, fieldErrors: { caratMax: "Maximum must exceed minimum" }, error: "Please review the carat range" };
  let referenceUrl: string | undefined;
  const ref0 = files(fd, "reference")[0];
  if (ref0) { try { referenceUrl = (await saveUpload(ref0, "image", "sourcing")).url; } catch (e) { return { ok: false, error: `Reference image: ${(e as Error).message}` }; } }
  const user = await getCurrentUser();
  const trade = user ? await prisma.tradeAccount.findUnique({ where: { userId: user.id } }) : null;
  const ref = await nextRef("SRC");
  const r = await prisma.sourcingRequest.create({ data: { ...d, ref, referenceUrl, userId: user?.id, isTrade: !!trade } });
  await logActivity("SOURCING", r.id, "Sourcing request submitted", user?.id, "SYSTEM");
  await notifyStaff(`New sourcing request ${ref}`, `${r.gemstone} × ${r.quantity}`);
  await acknowledge(r.email, ref, "gemstone sourcing request");
  await pushToCrm("sourcing.created", { ref, gemstone: r.gemstone });
  return { ok: true, ref, message: "Thank you — your sourcing request has been received." };
}

export async function submitConcierge(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await guard("concierge"))) return { ok: false, error: "Too many submissions. Please try again shortly." };
  if (fd.get("company_hp")) return { ok: true, ref: "—" };
  const parsed = conciergeSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const user = await getCurrentUser();
  const ref = await nextRef("CNC");
  const productId = parsed.data.productId && (await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true } }))?.id;
  const e = await prisma.conciergeEnquiry.create({ data: { ...parsed.data, productId: productId || null, ref, userId: user?.id } });
  await logActivity("CONCIERGE", e.id, `Enquiry received via website (preferred channel: ${e.channel})`, user?.id, "SYSTEM");
  await notifyStaff(`New concierge enquiry ${ref}`, `${e.type}: ${e.message.slice(0, 120)}`);
  await acknowledge(e.email, ref, "enquiry");
  return { ok: true, ref, message: "Thank you — VEYRA Concierge will respond shortly." };
}

export async function submitAppointment(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await guard("appointment"))) return { ok: false, error: "Too many submissions. Please try again shortly." };
  const parsed = appointmentSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const user = await getCurrentUser();
  const ref = await nextRef("APT");
  const a = await prisma.appointment.create({ data: { ...parsed.data, ref, userId: user?.id } });
  await logActivity("APPOINTMENT", a.id, "Consultation requested — awaiting confirmation", user?.id, "SYSTEM");
  await notifyStaff(`Consultation request ${ref}`, `${a.mode} · ${a.purpose} · ${a.preferredDate.toDateString()} ${a.preferredSlot}`);
  await acknowledge(a.email, ref, "consultation request");
  return { ok: true, ref, message: "Your consultation request has been received. We will confirm the time with you — it is not confirmed until you hear from us." };
}

export async function submitTradeApplication(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await guard("trade"))) return { ok: false, error: "Too many submissions. Please try again shortly." };
  const parsed = tradeSchema.safeParse(formToObject(fd, { arrays: ["interests"] }));
  if (!parsed.success) return zodErrors(parsed.error);
  const user = await getCurrentUser();
  const ref = await nextRef("TRD");
  const t = await prisma.tradeApplication.create({ data: { ...parsed.data, ref, userId: user?.id } });
  await logActivity("TRADE", t.id, "Trade application submitted", user?.id, "SYSTEM");
  await notifyStaff(`New trade application ${ref}`, `${t.companyName} (${t.businessType})`);
  await acknowledge(t.email, ref, "trade application");
  await pushToCrm("trade.applied", { ref, company: t.companyName });
  return { ok: true, ref, message: "Thank you — your application will be reviewed. Verification status will be shared by email." };
}

export async function submitTradeRequirement(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/trade");
  const acct = await prisma.tradeAccount.findUnique({ where: { userId: user.id } });
  if (!acct || acct.status !== "ACTIVE") return { ok: false, error: "An approved trade account is required" };
  const type = String(fd.get("type") || "");
  const details = String(fd.get("details") || "").trim().slice(0, 4000);
  const quantity = Number(fd.get("quantity")) || null;
  if (!["BULK_SOURCING", "MATCHED_PAIRS", "MANUFACTURING", "WHOLESALE"].includes(type) || !details) return { ok: false, error: "Please choose a type and describe your requirement" };
  const ref = await nextRef("TRQ");
  await prisma.tradeRequirement.create({ data: { ref, accountId: acct.id, type, details, quantity } });
  await notifyStaff(`Trade requirement ${ref}`, `${type}: ${details.slice(0, 100)}`);
  revalidatePath("/account/trade");
  return { ok: true, ref, message: "Requirement submitted." };
}

export async function requestReturn(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const number = String(fd.get("orderNumber") || "");
  const reason = String(fd.get("reason") || "").trim();
  const details = String(fd.get("details") || "").trim().slice(0, 2000);
  if (!reason) return { ok: false, error: "Please choose a reason" };
  const order = await prisma.order.findFirst({ where: { number, userId: user.id }, include: { items: { include: { product: true } }, returns: true } });
  if (!order) return { ok: false, error: "Order not found" };
  if (order.status !== "DELIVERED") return { ok: false, error: "Returns can be requested once an order has been delivered" };
  if (order.returns.some((r) => !["REJECTED", "COMPLETED"].includes(r.status))) return { ok: false, error: "A return request is already open for this order" };
  const delivered = await prisma.orderStatusHistory.findFirst({ where: { orderId: order.id, to: "DELIVERED" }, orderBy: { createdAt: "desc" } });
  const window = Math.min(...order.items.map((i) => (i.product.returnable ? i.product.returnWindowDays : 0)));
  if (window <= 0) return { ok: false, error: "Items in this order are not eligible for return (bespoke, personalised or made to order). Please contact Concierge if an item is faulty." };
  if (delivered && Date.now() - delivered.createdAt.getTime() > window * 864e5) return { ok: false, error: `The ${window}-day return window has passed. Please contact Concierge.` };
  const evidence: string[] = [];
  try { for (const f of files(fd, "evidence").slice(0, 4)) evidence.push((await saveUpload(f, "image", "returns")).url); } catch (e) { return { ok: false, error: (e as Error).message }; }
  await prisma.$transaction([
    prisma.returnRequest.create({ data: { orderId: order.id, userId: user.id, reason, details, evidenceUrls: evidence } }),
    prisma.order.update({ where: { id: order.id }, data: { status: "RETURN_REQUESTED", history: { create: { from: order.status, to: "RETURN_REQUESTED", note: `Customer return request: ${reason}`, actorId: user.id } } } }),
  ]);
  await audit(user.id, "return.requested", "Order", order.id);
  await notifyStaff(`Return requested for ${order.number}`, reason);
  revalidatePath(`/account/orders/${number}`);
  return { ok: true, message: "Return request submitted. We will review it and contact you." };
}

"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientIp, requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { nextRef } from "@/lib/refs";
import { notifyStaff } from "@/lib/notify";
import { audit, logActivity } from "@/lib/audit";
import { formToObject, zodErrors, type FormState } from "@/lib/validation";

/** Order statuses in which the customer has actually received the piece. */
const RECEIVED = ["DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUND_PROCESSING", "REFUNDED"] as const;
const OWNED = ["DELIVERED", "RETURN_REQUESTED"] as const;

const serviceSchema = z.object({
  orderItemId: z.string().min(1, "Choose the piece"),
  service: z.enum(["CLEANING", "RESIZING", "REPAIR", "INSPECTION", "VALUATION_DOCS"]),
  message: z.string().trim().min(10, "Please describe what you need (at least 10 characters)").max(2000),
  channel: z.enum(["EMAIL", "PHONE", "WHATSAPP"]).default("EMAIL"),
});

const SERVICE_LABEL: Record<z.infer<typeof serviceSchema>["service"], string> = {
  CLEANING: "Cleaning & polishing", RESIZING: "Resizing", REPAIR: "Repair", INSPECTION: "Setting inspection", VALUATION_DOCS: "Documentation / valuation support",
};

/** A service request for a piece the customer owns. Stored as a concierge enquiry (type SERVICE) so it lands in the unified enquiry centre. */
export async function requestService(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/account/documents");
  if (!rateLimit(`service:${user.id}:${await clientIp()}`, 6, 60 * 60_000).ok) return { ok: false, error: "Too many requests. Please try again later." };
  const parsed = serviceSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const item = await prisma.orderItem.findFirst({
    where: { id: parsed.data.orderItemId, order: { userId: user.id, status: { in: [...OWNED] } } },
    include: { order: { select: { number: true } } },
  });
  if (!item) return { ok: false, error: "That piece is not available for service requests on your account" };
  const ref = await nextRef("SRV");
  const e = await prisma.conciergeEnquiry.create({
    data: {
      ref, type: "SERVICE", userId: user.id, productId: item.productId, name: user.name, email: user.email, phone: user.phone ?? null, channel: parsed.data.channel,
      message: `[${SERVICE_LABEL[parsed.data.service]}] ${item.name} (${item.sku}) · order ${item.order.number}\n\n${parsed.data.message}`,
    },
  });
  await logActivity("CONCIERGE", e.id, `Service request (${SERVICE_LABEL[parsed.data.service]}) submitted from the customer account`, user.id, "SYSTEM");
  await notifyStaff(`New service request ${ref}`, `${SERVICE_LABEL[parsed.data.service]} · ${item.name}`);
  revalidatePath("/account/documents");
  return { ok: true, ref, message: `Service request ${ref} received. VEYRA Concierge will contact you to arrange it — nothing is collected or charged until you agree.` };
}

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().min(3, "Add a short title").max(120),
  body: z.string().trim().min(20, "Please write at least 20 characters").max(3000),
});

/** Reviews are accepted only from customers who received the piece, and are published only after moderation. */
export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/account/documents");
  if (!rateLimit(`review:${user.id}`, 10, 60 * 60_000).ok) return { ok: false, error: "Too many reviews submitted. Please try again later." };
  const parsed = reviewSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const bought = await prisma.orderItem.findFirst({ where: { productId: parsed.data.productId, order: { userId: user.id, status: { in: [...RECEIVED] } } }, select: { id: true } });
  if (!bought) return { ok: false, error: "Reviews can be written only for pieces delivered to you" };
  const existing = await prisma.review.findUnique({ where: { productId_userId: { productId: parsed.data.productId, userId: user.id } } });
  if (existing) return { ok: false, error: "You have already reviewed this piece" };
  await prisma.review.create({ data: { ...parsed.data, userId: user.id, verifiedPurchase: true, status: "PENDING" } });
  revalidatePath("/account/documents");
  return { ok: true, message: "Thank you — your review will appear once it has been checked by our team." };
}

export async function moderateReview(reviewId: string, status: "APPROVED" | "REJECTED") {
  const { requireStaff } = await import("@/lib/auth");
  const staff = await requireStaff("content.edit");
  const r = await prisma.review.update({ where: { id: reviewId }, data: { status }, include: { product: { select: { slug: true } } } });
  await audit(staff.id, `review.${status.toLowerCase()}`, "Review", reviewId);
  revalidatePath("/admin/reviews");
  revalidatePath(`/product/${r.product.slug}`);
}

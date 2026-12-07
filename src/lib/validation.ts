import { z } from "zod";

const trimmed = (max = 200) => z.string().trim().max(max);
const req = (label: string, max = 200) => z.string().trim().min(1, `${label} is required`).max(max);
const optional = (max = 200) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));
const money = z.union([z.string(), z.number()]).optional().transform((v) => {
  if (v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
});

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);
export const phoneSchema = z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number");
export const passwordSchema = z.string().min(10, "Use at least 10 characters").max(200).regex(/[A-Za-z]/, "Include a letter").regex(/[0-9]/, "Include a number");

export const registerSchema = z.object({ name: req("Name", 120), email: emailSchema, password: passwordSchema, marketingConsent: z.boolean().default(false) });
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });

export const addressSchema = z.object({
  fullName: req("Full name", 120),
  phone: phoneSchema,
  line1: req("Address line 1", 200),
  line2: optional(200),
  city: req("City", 100),
  state: req("State", 100),
  postalCode: req("Postal code", 20),
  country: z.string().trim().length(2),
});

export const checkoutSchema = z.object({
  email: emailSchema,
  phone: phoneSchema,
  name: req("Name", 120),
  shipping: addressSchema,
  billingSame: z.boolean(),
  billing: addressSchema.optional(),
  delivery: z.enum(["STANDARD_INSURED", "EXPRESS_INSURED", "STORE_COLLECTION"]),
  notes: optional(1000),
  acceptTerms: z.literal(true, { error: "Please accept the terms to continue" }),
});

export const bespokeSchema = z.object({
  name: req("Name", 120), email: emailSchema, phone: optional(30),
  category: req("Jewellery category", 60), metal: optional(60), gemstone: optional(100),
  budgetMin: money, budgetMax: money, occasion: optional(100), timeline: optional(60),
  inspiration: req("Design inspiration", 4000),
}).refine((d) => !d.budgetMin || !d.budgetMax || d.budgetMin <= d.budgetMax, { message: "Budget minimum must be below maximum", path: ["budgetMax"] });

export const sourcingSchema = z.object({
  name: req("Name", 120), email: emailSchema, phone: optional(30),
  gemstone: req("Gemstone", 80), variety: optional(80), colour: optional(80), shape: optional(60),
  caratMin: money, caratMax: money, dimensions: optional(100), treatmentPref: optional(100), certificationReq: optional(100),
  budgetMin: money, budgetMax: money, quantity: z.coerce.number().int().min(1).max(10000).default(1),
  intendedUse: optional(200), timeline: optional(60), notes: optional(3000),
});

export const conciergeSchema = z.object({
  name: req("Name", 120), email: emailSchema, phone: optional(30),
  type: z.enum(["GENERAL", "PRODUCT", "SOURCING_ASSIST", "BESPOKE_ASSIST", "GIFTING", "PRIVATE_CLIENT", "SERVICE"]),
  channel: z.enum(["EMAIL", "WHATSAPP", "PHONE", "WEBSITE"]).default("EMAIL"),
  message: req("Message", 4000), productId: optional(40),
});

export const appointmentSchema = z.object({
  name: req("Name", 120), email: emailSchema, phone: optional(30),
  mode: z.enum(["VIRTUAL", "IN_PERSON", "PHONE"]),
  purpose: req("Purpose", 100),
  preferredDate: z.coerce.date().refine((d) => d.getTime() > Date.now() - 864e5, "Choose a future date"),
  preferredSlot: req("Time slot", 40),
  notes: optional(2000),
});

export const tradeSchema = z.object({
  companyName: req("Company name", 160), contactName: req("Contact name", 120), email: emailSchema, phone: phoneSchema,
  country: z.string().trim().length(2).default("IN"),
  gstin: optional(20).refine((v) => !v || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), "GSTIN format looks incorrect"),
  businessType: req("Business type", 80), website: optional(200), yearsInBusiness: z.coerce.number().int().min(0).max(200).optional(),
  interests: z.array(z.string().max(40)).max(10).default([]),
  requirements: req("Requirements", 4000),
});

export const productSchema = z.object({
  name: req("Name", 160), sku: req("SKU", 40).regex(/^[A-Z0-9-]+$/, "SKU: uppercase letters, digits and dashes"),
  slug: req("Slug", 160).regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, digits and dashes"),
  type: z.enum(["JEWELLERY", "LOOSE_GEMSTONE", "LOOSE_DIAMOND"]),
  categoryId: req("Category", 40), collectionId: optional(40),
  shortDescription: optional(300), description: optional(8000),
  price: z.coerce.number().positive("Price must be positive").max(1e10), compareAtPrice: money, costPrice: money, manufacturingCost: money,
  fulfilment: z.enum(["READY_STOCK", "MADE_TO_ORDER", "SOURCED_ON_REQUEST", "ONE_OF_ONE"]),
  dispatchDaysMin: z.coerce.number().int().min(0).max(365), dispatchDaysMax: z.coerce.number().int().min(0).max(365),
  metalType: optional(60), metalPurity: optional(30), metalColour: optional(40), metalWeightG: money,
  style: optional(60), occasion: optional(60), ringSizes: optional(200), dimensions: optional(120),
  careInstructions: optional(2000), warranty: optional(1000), returnable: z.boolean(), returnWindowDays: z.coerce.number().int().min(0).max(90),
  seoTitle: optional(160), seoDescription: optional(300),
  featured: z.boolean(), newArrival: z.boolean(), highJewellery: z.boolean(), bridal: z.boolean(), mens: z.boolean(), personalisable: z.boolean(), isOneOfOne: z.boolean(), isDemo: z.boolean(),
}).refine((d) => d.dispatchDaysMin <= d.dispatchDaysMax, { message: "Dispatch min must be ≤ max", path: ["dispatchDaysMax"] })
  .refine((d) => !d.compareAtPrice || d.compareAtPrice > d.price, { message: "Compare-at price must exceed the price", path: ["compareAtPrice"] });

export const articleSchema = z.object({
  title: req("Title", 200), slug: req("Slug", 160).regex(/^[a-z0-9-]+$/), excerpt: req("Excerpt", 400), body: req("Body", 50000),
  categoryId: req("Category", 40), tags: trimmed(300), coverImage: optional(500), status: z.enum(["DRAFT", "PUBLISHED"]),
  seoTitle: optional(160), seoDescription: optional(300), readMinutes: z.coerce.number().int().min(1).max(60).default(4),
});

/** Convert FormData to a plain object, handling checkboxes and repeated fields. */
export function formToObject(fd: FormData, opts: { booleans?: string[]; arrays?: string[] } = {}) {
  const o: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string") continue;
    if (opts.arrays?.includes(k)) { const arr = (o[k] as string[] | undefined) ?? []; arr.push(v); o[k] = arr; }
    else o[k] = v;
  }
  for (const b of opts.booleans ?? []) o[b] = fd.get(b) === "on" || fd.get(b) === "true";
  return o;
}

/** redirectTo: the client navigates there after success (avoids relying on in-action redirects). */
export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; ref?: string; message?: string; redirectTo?: string } | null;

export function zodErrors(e: z.ZodError): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const i of e.issues) fieldErrors[i.path.join(".")] ??= i.message;
  return { ok: false, error: "Please review the highlighted fields", fieldErrors };
}

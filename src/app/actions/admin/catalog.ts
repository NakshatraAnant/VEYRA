"use server";
import { revalidatePath } from "next/cache";
import type { CheckState, DocumentType, GemForm, GemGrouping, OptionDimension, ProductStatus, VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { act, bool, fileOf, num, str } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { can } from "@/lib/rbac";
import { adjustStock } from "@/lib/inventory";
import { saveUpload } from "@/lib/storage";
import { encrypt } from "@/lib/crypto";
import { buildSearchText } from "@/lib/catalog";
import { formToObject, productSchema, zodErrors, type FormState } from "@/lib/validation";

const FLAGS = ["featured", "newArrival", "highJewellery", "bridal", "mens", "personalisable", "isOneOfOne", "isDemo", "returnable"];

async function refreshSearch(productId: string) {
  const p = await prisma.product.findUnique({ where: { id: productId }, include: { gemstones: true, diamond: true, category: true, collection: true } });
  if (!p) return;
  const extra = [p.category.name, p.collection?.name, p.occasion, ...p.gemstones.flatMap((g) => [g.variety, g.species, g.colour, g.shape, g.isLabGrown ? "lab-grown laboratory" : "natural"]),
    p.diamond ? `${p.diamond.origin === "LAB_GROWN" ? "lab-grown laboratory" : "natural"} diamond ${p.diamond.shape} ${p.diamond.fancyColour ?? ""}` : null];
  await prisma.product.update({ where: { id: productId }, data: { searchText: buildSearchText(p, extra) } });
}

export async function saveProduct(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  let createdId: string | null = null;
  const res = await act("products.edit", async (user) => {
    const parsed = productSchema.safeParse(formToObject(fd, { booleans: FLAGS }));
    if (!parsed.success) return zodErrors(parsed.error);
    const d = parsed.data;
    const showCosts = can(user.role, "costs.view");
    const data = {
      name: d.name, sku: d.sku, slug: d.slug, type: d.type, categoryId: d.categoryId, collectionId: d.collectionId || null,
      shortDescription: d.shortDescription || null, description: d.description || null, price: d.price, compareAtPrice: d.compareAtPrice ?? null,
      ...(showCosts ? { costPrice: d.costPrice ?? null, manufacturingCost: d.manufacturingCost ?? null } : {}),
      fulfilment: d.fulfilment, dispatchDaysMin: d.dispatchDaysMin, dispatchDaysMax: d.dispatchDaysMax,
      metalType: d.metalType || null, metalPurity: d.metalPurity || null, metalColour: d.metalColour || null, metalWeightG: d.metalWeightG ?? null,
      style: d.style || null, occasion: d.occasion || null, ringSizes: d.ringSizes || null, dimensions: d.dimensions || null,
      careInstructions: d.careInstructions || null, warranty: d.warranty || null, returnable: d.returnable, returnWindowDays: d.returnWindowDays,
      seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null,
      featured: d.featured, newArrival: d.newArrival, highJewellery: d.highJewellery, bridal: d.bridal, mens: d.mens, personalisable: d.personalisable, isOneOfOne: d.isOneOfOne, isDemo: d.isDemo,
    };
    const clash = await prisma.product.findFirst({ where: { OR: [{ sku: d.sku }, { slug: d.slug }], NOT: id ? { id } : undefined } });
    if (clash) return { ok: false, error: clash.sku === d.sku ? "That SKU is already in use" : "That slug is already in use", fieldErrors: clash.sku === d.sku ? { sku: "In use" } : { slug: "In use" } };
    let pid = id;
    if (id) await prisma.product.update({ where: { id }, data });
    else {
      const p = await prisma.product.create({ data: { ...data, status: "DRAFT", inventory: { create: { ownership: d.fulfilment === "MADE_TO_ORDER" ? "MADE_TO_ORDER" : "OWNED" } }, verification: { create: {} } } });
      pid = p.id; createdId = p.id;
    }
    // Centre / loose gemstone (optional)
    const variety = str(fd, "gem.variety", 60);
    if (variety) {
      const g = {
        variety, species: str(fd, "gem.species", 60) ?? variety, colour: str(fd, "gem.colour", 60), shape: str(fd, "gem.shape", 40), cut: str(fd, "gem.cut", 40),
        form: (str(fd, "gem.form", 20) ?? "FACETED") as GemForm, grouping: (str(fd, "gem.grouping", 20) ?? "SINGLE") as GemGrouping, pieces: num(fd, "gem.pieces") ?? 1,
        caratWeight: num(fd, "gem.caratWeight"), dimensionsMm: str(fd, "gem.dimensionsMm", 60), clarity: str(fd, "gem.clarity", 40), isLabGrown: bool(fd, "gem.isLabGrown"),
        treatment: str(fd, "gem.treatment", 120) ?? "Not yet assessed", treatmentBasis: str(fd, "gem.treatmentBasis", 120) ?? "Not assessed",
        origin: str(fd, "gem.origin", 80), originBasis: str(fd, "gem.originBasis", 80) ?? (str(fd, "gem.origin", 80) ? "Seller estimate" : "Unknown"),
      };
      const existing = await prisma.productGemstone.findFirst({ where: { productId: pid!, role: { in: ["CENTRE", "LOOSE"] } } });
      if (existing) await prisma.productGemstone.update({ where: { id: existing.id }, data: g });
      else await prisma.productGemstone.create({ data: { ...g, productId: pid!, role: d.type === "JEWELLERY" ? "CENTRE" : "LOOSE" } });
    }
    const dShape = str(fd, "dia.shape", 40); const dCarat = num(fd, "dia.caratWeight"); const dOrigin = str(fd, "dia.origin", 20);
    if (dShape && dCarat && (dOrigin === "NATURAL" || dOrigin === "LAB_GROWN")) {
      const spec = { origin: dOrigin as "NATURAL" | "LAB_GROWN", shape: dShape, caratWeight: dCarat, growthMethod: dOrigin === "LAB_GROWN" ? str(fd, "dia.growthMethod", 20) : null, colourGrade: str(fd, "dia.colourGrade", 20), fancyColour: str(fd, "dia.fancyColour", 60), clarityGrade: str(fd, "dia.clarityGrade", 20), cutGrade: str(fd, "dia.cutGrade", 20), polish: str(fd, "dia.polish", 20), symmetry: str(fd, "dia.symmetry", 20), fluorescence: str(fd, "dia.fluorescence", 20) };
      await prisma.diamondSpec.upsert({ where: { productId: pid! }, create: { ...spec, productId: pid! }, update: spec });
    }
    const supplierId = str(fd, "supplierId", 40);
    if (supplierId) {
      const link = { supplierRef: str(fd, "supplierRef", 60), leadTimeDays: num(fd, "supplierLeadTime"), ...(showCosts ? { costPrice: num(fd, "supplierCost") } : {}) };
      await prisma.supplierProduct.upsert({ where: { supplierId_productId: { supplierId, productId: pid! } }, create: { supplierId, productId: pid!, ...link }, update: link });
    }
    await refreshSearch(pid!);
    await audit(user.id, id ? "product.update" : "product.create", "Product", pid);
    revalidatePath("/admin/products"); revalidatePath(`/product/${d.slug}`);
    return { ok: true, message: "Product saved" };
  });
  if (createdId && res?.ok) return { ...res, redirectTo: `/admin/products/${createdId}?created=1` };
  return res;
}

export async function setProductStatus(id: string, status: ProductStatus, _: FormState, _fd: FormData): Promise<FormState> {
  return act("products.publish", async (user) => {
    const p = await prisma.product.findUnique({ where: { id }, include: { media: true, category: true } });
    if (!p) throw new Error("Product not found");
    if (status === "PUBLISHED") {
      const problems: string[] = [];
      if (Number(p.price) <= 0) problems.push("a price");
      if (!p.media.some((m) => m.type === "IMAGE")) problems.push("at least one image");
      if (!p.shortDescription) problems.push("a short description");
      if (problems.length) return { ok: false, error: `Before publishing, add ${problems.join(", ")}.` };
    }
    await prisma.product.update({ where: { id }, data: { status, publishedAt: status === "PUBLISHED" ? (p.publishedAt ?? new Date()) : p.publishedAt } });
    await audit(user.id, `product.${status.toLowerCase()}`, "Product", id);
    revalidatePath("/admin/products"); revalidatePath(`/product/${p.slug}`); revalidatePath(`/jewellery/${p.category.slug}`);
    return { ok: true, message: `Product ${status.toLowerCase()}` };
  });
}

export async function uploadProductMedia(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("products.edit", async (user) => {
    const f = fileOf(fd, "file");
    if (!f) return { ok: false, error: "Choose an image or video to upload" };
    // Images (≤8 MB) or MP4 video (≤11 MB, the upload limit) — type decided by magic bytes, not the file name.
    const isVideo = f.type === "video/mp4" || /\.mp4$/i.test(f.name);
    const { url, mime } = await saveUpload(f, isVideo ? "media" : "image", "products");
    const type = mime.startsWith("video/") ? "VIDEO" : "IMAGE";
    const count = await prisma.productMedia.count({ where: { productId: id } });
    await prisma.productMedia.create({ data: { productId: id, url, type, alt: str(fd, "alt", 200) ?? "Product media", label: str(fd, "label", 40), sortOrder: count } });
    await audit(user.id, "product.media.add", "Product", id, { type });
    revalidatePath(`/admin/products/${id}`);
    return { ok: true, message: type === "VIDEO" ? "Video uploaded" : "Image uploaded" };
  });
}

export async function deleteMedia(mediaId: string) {
  await act("products.edit", async (user) => {
    const m = await prisma.productMedia.delete({ where: { id: mediaId } });
    await audit(user.id, "product.media.delete", "Product", m.productId);
    revalidatePath(`/admin/products/${m.productId}`);
  });
}

export async function addDocument(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("products.edit", async (user) => {
    const title = str(fd, "title", 160);
    if (!title) return { ok: false, error: "Title is required" };
    const f = fileOf(fd, "file");
    const url = f ? (await saveUpload(f, "document", "documents")).url : null;
    const verifyUrl = str(fd, "verifyUrl", 500);
    if (verifyUrl && !/^https:\/\//.test(verifyUrl)) return { ok: false, error: "Verification link must be an https URL" };
    const isIndependent = bool(fd, "isIndependent");
    if (isIndependent && !(url || verifyUrl) ) return { ok: false, error: "An independent laboratory document needs the report file or the laboratory's verification link" };
    if (isIndependent && !bool(fd, "staffChecked")) return { ok: false, error: "Confirm that you have checked the report against the stone/piece before marking it independent" };
    await prisma.productDocument.create({ data: { productId: id, type: (str(fd, "type", 20) ?? "OTHER") as DocumentType, title, url, issuer: str(fd, "issuer", 120), reportNumber: str(fd, "reportNumber", 60), issuedAt: str(fd, "issuedAt") ? new Date(String(fd.get("issuedAt"))) : null, isIndependent, verifyUrl, verifiedById: isIndependent ? user.id : null, verifiedAt: isIndependent ? new Date() : null } });
    await audit(user.id, "product.document.add", "Product", id, { title, isIndependent });
    revalidatePath(`/admin/products/${id}`);
    return { ok: true, message: "Document added" };
  });
}

export async function deleteDocument(docId: string) {
  await act("products.edit", async (user) => {
    const d = await prisma.productDocument.delete({ where: { id: docId } });
    await audit(user.id, "product.document.delete", "Product", d.productId);
    revalidatePath(`/admin/products/${d.productId}`);
  });
}

const CHECKS = ["inspection", "documentation", "treatmentDisclosure", "specificationReview", "imageReview", "certificateReview"] as const;
export async function saveVerification(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("products.publish", async (user) => {
    const data: Record<string, CheckState | string | null> = { reviewerId: user.id, notes: str(fd, "notes", 2000) };
    for (const c of CHECKS) { const v = String(fd.get(c) ?? "PENDING"); data[c] = (["PENDING", "PASSED", "FAILED", "NOT_APPLICABLE"].includes(v) ? v : "PENDING") as CheckState; }
    if (data.certificateReview === "PASSED") {
      const indep = await prisma.productDocument.count({ where: { productId: id, isIndependent: true } });
      if (!indep) return { ok: false, error: "Certificate review can only pass when an independent laboratory document is attached" };
    }
    await prisma.productVerification.upsert({ where: { productId: id }, create: { productId: id, ...data }, update: data });
    await audit(user.id, "product.verification", "Product", id, data as never);
    revalidatePath(`/admin/products/${id}`);
    return { ok: true, message: "Verification updated" };
  });
}

export async function addOption(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return act("products.edit", async (user) => {
    const dimension = str(fd, "dimension", 20) as OptionDimension | null; const code = str(fd, "code", 40)?.toUpperCase().replace(/[^A-Z0-9_.-]/g, "_"); const label = str(fd, "label", 80);
    if (!dimension || !code || !label) return { ok: false, error: "Dimension, code and label are required" };
    const excludes = (str(fd, "excludes", 400) ?? "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
    const isDefault = bool(fd, "isDefault");
    if (isDefault) await prisma.productOption.updateMany({ where: { productId: id, dimension }, data: { isDefault: false } });
    await prisma.productOption.upsert({ where: { productId_dimension_code: { productId: id, dimension, code } }, create: { productId: id, dimension, code, label, priceDelta: num(fd, "priceDelta") ?? 0, leadTimeDays: num(fd, "leadTimeDays") ?? 0, isDefault, excludes, swatch: str(fd, "swatch", 20) }, update: { label, priceDelta: num(fd, "priceDelta") ?? 0, leadTimeDays: num(fd, "leadTimeDays") ?? 0, isDefault, excludes, swatch: str(fd, "swatch", 20) } });
    await prisma.product.update({ where: { id }, data: { configurable: true } });
    await audit(user.id, "product.option.save", "Product", id, { dimension, code });
    revalidatePath(`/admin/products/${id}`);
    return { ok: true, message: "Option saved" };
  });
}

export async function toggleOption(optionId: string) {
  await act("products.edit", async () => {
    const o = await prisma.productOption.findUnique({ where: { id: optionId } });
    if (!o) return;
    await prisma.productOption.update({ where: { id: optionId }, data: { available: !o.available } });
    revalidatePath(`/admin/products/${o.productId}`);
  });
}

export async function deleteOption(optionId: string) {
  await act("products.edit", async (user) => {
    const o = await prisma.productOption.delete({ where: { id: optionId } });
    const left = await prisma.productOption.count({ where: { productId: o.productId } });
    if (!left) await prisma.product.update({ where: { id: o.productId }, data: { configurable: false } });
    await audit(user.id, "product.option.delete", "Product", o.productId);
    revalidatePath(`/admin/products/${o.productId}`);
  });
}

export async function adjustInventory(_: FormState, fd: FormData): Promise<FormState> {
  return act("inventory.edit", async (user) => {
    const productId = str(fd, "productId", 40); const type = str(fd, "type", 20) as "RECEIVE" | "ADJUST" | "RETURN_IN" | "INSPECT_IN" | "INSPECT_OUT"; const qty = num(fd, "quantity"); const reason = str(fd, "reason", 300);
    if (!productId || !type || !qty || !reason) return { ok: false, error: "Product, movement type, quantity and reason are required" };
    if (type !== "ADJUST" && qty <= 0) return { ok: false, error: "Quantity must be positive" };
    await adjustStock(productId, type, Math.trunc(qty), reason, user.id);
    const ownership = str(fd, "ownership", 20); const location = str(fd, "location", 120); const threshold = num(fd, "lowStockThreshold");
    if (ownership || location || threshold != null) await prisma.inventory.update({ where: { productId }, data: { ...(ownership ? { ownership: ownership as never } : {}), ...(location ? { location } : {}), ...(threshold != null ? { lowStockThreshold: threshold } : {}) } });
    await audit(user.id, "inventory.adjust", "Product", productId, { type, qty, reason });
    revalidatePath("/admin/inventory");
    return { ok: true, message: "Stock updated" };
  });
}

export async function saveSupplier(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  let createdId: string | null = null;
  const res = await act("suppliers.edit", async (user): Promise<FormState> => {
    const name = str(fd, "name", 160);
    if (!name) return { ok: false, error: "Supplier name is required", fieldErrors: { name: "Required" } };
    const email = str(fd, "email", 160);
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: "Invalid email", fieldErrors: { email: "Invalid" } };
    const data = {
      name, legalName: str(fd, "legalName", 160), contactName: str(fd, "contactName", 120), email, phone: str(fd, "phone", 40), address: str(fd, "address", 400),
      country: str(fd, "country", 2)?.toUpperCase() ?? "IN", businessType: str(fd, "businessType", 80), specialisation: str(fd, "specialisation", 200),
      verificationStatus: (str(fd, "verificationStatus", 20) ?? "UNVERIFIED") as VerificationStatus, commercialTerms: str(fd, "commercialTerms", 2000),
      performanceNotes: str(fd, "performanceNotes", 2000), isActive: bool(fd, "isActive"),
    };
    const bank = str(fd, "bankDetails", 1000);
    const bankData = bank && can(user.role, "suppliers.bank") ? { bankDetailsEnc: encrypt(bank) } : {};
    if (id) await prisma.supplier.update({ where: { id }, data: { ...data, ...bankData } });
    else createdId = (await prisma.supplier.create({ data: { ...data, ...bankData } })).id;
    await audit(user.id, id ? "supplier.update" : "supplier.create", "Supplier", id ?? createdId, { bankUpdated: !!bankData.bankDetailsEnc });
    revalidatePath("/admin/suppliers");
    return { ok: true, message: "Supplier saved" };
  });
  if (createdId && res?.ok) return { ...res, redirectTo: `/admin/suppliers/${createdId}` };
  return res;
}

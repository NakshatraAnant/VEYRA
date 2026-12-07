import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// ── Minimal stand-ins for the Next.js request context, so real server actions can run against the test database ──
const jar = new Map<string, string>();
let ip = "10.0.0.1";
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-forwarded-for": ip, "user-agent": "vitest" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));

import { prisma } from "@/lib/db";
import { hashPassword, SESSION_COOKIE, createSession } from "@/lib/auth";
import { login, register } from "@/app/actions/auth";
import { addToCart } from "@/app/actions/cart";
import { getCartView } from "@/lib/cart";
import { createOrderFromCart } from "@/lib/orders";
import { submitBespoke, submitSourcing } from "@/app/actions/enquiries";
import { adjustInventory, saveProduct, setProductStatus } from "@/app/actions/admin/catalog";
import { requestService, submitReview } from "@/app/actions/aftercare";
import { listProducts } from "@/lib/catalog";
import { GET as productFeed } from "@/app/api/feeds/products/route";
import { makeProduct, resetDb } from "./helpers";

const form = (o: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(o)) fd.append(k, v); return fd; };
const PW = "Integration-Test-Pass-9!";
let ipN = 0;

beforeEach(async () => {
  await resetDb();
  jar.clear();
  ip = `10.0.${Math.floor(++ipN / 250)}.${ipN % 250}`; // fresh client per test so rate limits do not interfere
  await prisma.country.create({ data: { code: "IN", name: "India", currency: "INR", shippingEnabled: true, checkoutEnabled: true, taxLabel: "GST", taxRatePercent: 3, postalPattern: "^[1-9][0-9]{5}$" } });
});
afterAll(() => prisma.$disconnect());

async function staffSession(role: "SUPER_ADMIN" | "CONTENT_MANAGER" = "SUPER_ADMIN") {
  const u = await prisma.user.create({ data: { email: `${role.toLowerCase()}-${Date.now()}@example.test`, name: "Staff", role, passwordHash: await hashPassword(PW) } });
  jar.clear();
  await createSession(u.id);
  return u;
}

const address = { fullName: "Asha Rao", phone: "9876543210", line1: "12 MG Road", city: "Bengaluru", state: "Karnataka", postalCode: "560001", country: "IN" };

describe("authentication", () => {
  it("registers, refuses duplicates and wrong passwords, and signs in with a session", async () => {
    const r = await register(null, form({ name: "Asha Rao", email: "asha@example.test", password: PW }));
    expect(r?.ok).toBe(true);
    expect(jar.get(SESSION_COOKIE)).toBeTruthy();
    const u = await prisma.user.findUniqueOrThrow({ where: { email: "asha@example.test" } });
    expect(u.passwordHash).not.toContain(PW);
    expect(u.role).toBe("CUSTOMER");

    jar.clear();
    expect((await register(null, form({ name: "Asha", email: "asha@example.test", password: PW })))?.ok).toBe(false);
    expect((await login(null, form({ email: "asha@example.test", password: "wrong-password" })))?.ok).toBe(false);
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();
    const ok = await login(null, form({ email: "asha@example.test", password: PW }));
    expect(ok).toMatchObject({ ok: true, redirectTo: "/account" });
    expect(await prisma.session.count({ where: { userId: u.id } })).toBe(2);
  });

  it("denies the admin area to customer accounts", async () => {
    await register(null, form({ name: "Cust", email: "cust@example.test", password: PW }));
    jar.clear();
    const r = await login(null, form({ email: "cust@example.test", password: PW, area: "admin" }));
    expect(r).toMatchObject({ ok: false });
    expect(jar.get(SESSION_COOKIE)).toBeUndefined();
  });
});

describe("cart persistence and checkout", () => {
  it("keeps a guest bag, merges it into the account on registration and validates stock", async () => {
    const p = await makeProduct({ onHand: 2, price: 100000 });
    expect((await addToCart({ productId: p.id, quantity: 1 })).ok).toBe(true);
    expect((await addToCart({ productId: p.id, quantity: 5 })).ok).toBe(false); // more than available
    await register(null, form({ name: "Guest Buyer", email: "guest@example.test", password: PW }));
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "guest@example.test" } });
    const cart = await prisma.cart.findFirstOrThrow({ where: { userId: user.id }, include: { items: true } });
    expect(cart.items).toHaveLength(1);
    const view = await getCartView();
    expect(view.lines[0]).toMatchObject({ productId: p.id, quantity: 1 });
  });

  it("creates an order that reserves stock and links it to an active trade account", async () => {
    const p = await makeProduct({ onHand: 3, price: 100000 });
    await register(null, form({ name: "Trade Buyer", email: "trade@example.test", password: PW }));
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "trade@example.test" } });
    const trade = await prisma.tradeAccount.create({ data: { userId: user.id, discountPercent: 10, status: "ACTIVE" } });
    await addToCart({ productId: p.id, quantity: 1 });
    const view = await getCartView();
    expect(view.lines[0].unitMinor).toBe(9000000); // 10% trade price on ₹1,00,000
    const order = await createOrderFromCart({ userId: user.id, email: user.email, phone: "9876543210", name: user.name, shipping: address, billing: address, delivery: "STANDARD_INSURED", provider: "demo", isDemo: true });
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.tradeAccountId).toBe(trade.id);
    const inv = await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } });
    expect(inv.reserved).toBe(1);
  });

  it("refuses checkout to countries that are not enabled", async () => {
    const p = await makeProduct({ onHand: 1 });
    await addToCart({ productId: p.id });
    await prisma.country.create({ data: { code: "US", name: "United States", currency: "USD" } });
    await expect(createOrderFromCart({ userId: null, email: "x@example.test", phone: "9876543210", name: "X", shipping: { ...address, country: "US", postalCode: "10001" }, billing: address, delivery: "STANDARD_INSURED", provider: "demo", isDemo: true })).rejects.toThrow(/do not yet deliver/);
  });
});

describe("enquiry submission", () => {
  it("stores bespoke and sourcing enquiries with unique references", async () => {
    const b = await submitBespoke(null, form({ name: "Meera", email: "meera@example.test", category: "Rings", inspiration: "An emerald three-stone ring in yellow gold.", budgetMin: "200000", budgetMax: "400000" }));
    expect(b).toMatchObject({ ok: true });
    expect(b?.ref).toMatch(/^BSP-\d{4}-\d{5}$/);
    expect(await prisma.bespokeProject.findUnique({ where: { ref: b!.ref! } })).toMatchObject({ status: "NEW", category: "Rings" });
    const s = await submitSourcing(null, form({ name: "Dev", email: "dev@example.test", gemstone: "Sapphire", quantity: "2" }));
    expect(s?.ref).toMatch(/^SRC-/);
    expect(await prisma.sourcingRequest.count()).toBe(1);
    const bad = await submitBespoke(null, form({ name: "", email: "not-an-email", category: "" }));
    expect(bad?.ok).toBe(false);
    expect(Object.keys(bad?.fieldErrors ?? {})).toEqual(expect.arrayContaining(["email"]));
  });
});

describe("admin updates", () => {
  it("creates a product, blocks publishing without an image, and records stock movements", async () => {
    await staffSession("SUPER_ADMIN");
    const cat = await prisma.category.create({ data: { slug: "rings", name: "Rings", kind: "JEWELLERY" } });
    const res = await saveProduct(null, null, form({ name: "Integration Ring", sku: "VEY-INT-1", slug: "integration-ring", type: "JEWELLERY", categoryId: cat.id, price: "75000", fulfilment: "READY_STOCK", dispatchDaysMin: "3", dispatchDaysMax: "7", returnWindowDays: "15", shortDescription: "Test" }));
    expect(res, JSON.stringify(res)).toMatchObject({ ok: true });
    const p = await prisma.product.findUniqueOrThrow({ where: { sku: "VEY-INT-1" } });
    expect(p.status).toBe("DRAFT");
    const pub = await setProductStatus(p.id, "PUBLISHED", null, new FormData());
    expect(pub).toMatchObject({ ok: false });
    expect(pub?.error).toMatch(/image/);
    const mv = await adjustInventory(null, form({ productId: p.id, type: "RECEIVE", quantity: "4", reason: "Received from workshop" }));
    expect(mv, JSON.stringify(mv)).toMatchObject({ ok: true });
    expect((await prisma.inventory.findUniqueOrThrow({ where: { productId: p.id } })).onHand).toBe(4);
    expect(await prisma.inventoryMovement.count({ where: { productId: p.id } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { entityId: p.id } })).toBeGreaterThan(0);
  });

  it("refuses product changes for roles without the permission", async () => {
    await staffSession("CONTENT_MANAGER");
    const cat = await prisma.category.create({ data: { slug: "rings", name: "Rings", kind: "JEWELLERY" } });
    const res = await saveProduct(null, null, form({ name: "Nope", sku: "VEY-NOPE", slug: "nope", type: "JEWELLERY", categoryId: cat.id, price: "1000", fulfilment: "READY_STOCK", dispatchDaysMin: "1", dispatchDaysMax: "2", returnWindowDays: "15" }));
    expect(res?.ok).toBe(false);
    expect(await prisma.product.count({ where: { sku: "VEY-NOPE" } })).toBe(0);
  });
});

describe("aftercare: verified reviews and service requests", () => {
  it("accepts reviews and service requests only for delivered pieces, and holds reviews for moderation", async () => {
    const p = await makeProduct({ onHand: 1 });
    await register(null, form({ name: "Owner", email: "owner@example.test", password: PW }));
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "owner@example.test" } });
    const review = { productId: p.id, rating: "5", title: "Beautiful", body: "Exactly as described, beautifully finished." };
    expect((await submitReview(null, form(review)))?.ok).toBe(false); // not purchased
    const order = await prisma.order.create({ data: { number: "VEY-T-1", userId: user.id, email: user.email, phone: "9876543210", customerName: "Owner", status: "SHIPPED", subtotal: 50000, taxTotal: 0, shippingTotal: 0, total: 50000, shippingAddress: {}, billingAddress: {}, items: { create: { productId: p.id, sku: p.sku, name: p.name, unitPrice: 50000, quantity: 1, lineTotal: 50000, fulfilment: "READY_STOCK" } } }, include: { items: true } });
    expect((await submitReview(null, form(review)))?.ok).toBe(false); // shipped, not yet delivered
    expect((await requestService(null, form({ orderItemId: order.items[0].id, service: "CLEANING", message: "Please clean and check the prongs." })))?.ok).toBe(false);
    await prisma.order.update({ where: { id: order.id }, data: { status: "DELIVERED" } });
    expect((await submitReview(null, form(review)))?.ok).toBe(true);
    expect((await submitReview(null, form(review)))?.ok).toBe(false); // one review per piece
    expect(await prisma.review.findFirst({ where: { productId: p.id } })).toMatchObject({ status: "PENDING", verifiedPurchase: true });
    const svc = await requestService(null, form({ orderItemId: order.items[0].id, service: "CLEANING", message: "Please clean and check the prongs." }));
    expect(svc).toMatchObject({ ok: true });
    expect(await prisma.conciergeEnquiry.findFirst({ where: { ref: svc!.ref! } })).toMatchObject({ type: "SERVICE", userId: user.id, productId: p.id });
  });
});

describe("product catalogue and feed", () => {
  it("lists only published products and keeps demonstration products out of the feed", async () => {
    const live = await makeProduct({ onHand: 1 });
    await prisma.product.update({ where: { id: live.id }, data: { isDemo: false, name: "Live Emerald Ring", media: { create: { url: "/x.png", alt: "x" } } } });
    const draft = await makeProduct({ onHand: 1 });
    await prisma.product.update({ where: { id: draft.id }, data: { status: "DRAFT" } });
    const demo = await makeProduct({ onHand: 1 });
    await prisma.product.update({ where: { id: demo.id }, data: { media: { create: { url: "/y.png", alt: "y" } } } });
    const list = await listProducts({ categorySlug: "test-rings" }, {});
    const ids = list.items.map((i) => i.id);
    expect(ids).toContain(live.id);
    expect(ids).not.toContain(draft.id);
    const res = await productFeed(new (await import("next/server")).NextRequest("http://localhost/api/feeds/products"));
    const xml = await res.text();
    expect(xml).toContain(live.sku);
    expect(xml).not.toContain(demo.sku);
    expect(xml).not.toContain(draft.sku);
  });
});

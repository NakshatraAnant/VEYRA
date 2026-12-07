/* VEYRA seed — DEMONSTRATION DATA ONLY. Refuses to run against production unless SEED_FORCE=1. */
import "dotenv/config";
import { PrismaClient, type OptionDimension, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { renderArt, type ArtSpec } from "../src/lib/art";
import { GEM_GUIDES } from "./data/gemstones";
import { DEMO_PRODUCTS, type DemoProduct } from "./data/products";
import { ARTICLES, COLLECTIONS, FAQS, JOURNAL_CATEGORIES, POLICIES, POLICY_BODIES } from "./data/content";
import { JEWELLERY_CATEGORIES } from "../src/lib/site";
import { ACHIEVEMENTS, CHALLENGES, EVENTS, LESSONS, TIERS } from "./data/experience";

const prisma = new PrismaClient();
const PUB = path.join(process.cwd(), "public", "media");

function writeArt(rel: string, spec: ArtSpec) {
  const file = path.join(PUB, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, renderArt(spec));
  return `/media/${rel}`;
}

const CATEGORY_ART: Record<string, ArtSpec> = {
  rings: { composition: "halo", gem: "emerald", shape: "emerald", metal: "yellow" },
  "engagement-rings": { composition: "solitaire", gem: "diamond", shape: "oval", metal: "white" },
  "wedding-bands": { composition: "band", gem: "diamond", metal: "white", backdrop: "graphite" },
  earrings: { composition: "earrings", gem: "ruby", shape: "pear", metal: "rose", backdrop: "emerald" },
  necklaces: { composition: "necklace", gem: "sapphire", shape: "pear", metal: "white" },
  pendants: { composition: "pendant", gem: "tanzanite", shape: "cushion", metal: "white", backdrop: "graphite" },
  bracelets: { composition: "bracelet", gem: "emerald", shape: "oval", metal: "yellow" },
  bangles: { composition: "bangle", gem: "ruby", metal: "yellow", backdrop: "graphite" },
  chains: { composition: "chain", metal: "yellow" },
  "tennis-jewellery": { composition: "tennis", gem: "diamond", metal: "white", backdrop: "graphite" },
  brooches: { composition: "brooch", gem: "tanzanite", metal: "white", backdrop: "champagne" },
  cufflinks: { composition: "cufflinks", gem: "sapphire", metal: "white" },
  "jewellery-sets": { composition: "set", gem: "emerald", shape: "pear", metal: "yellow", backdrop: "emerald" },
  "mens-jewellery": { composition: "signet", gem: "ruby", metal: "yellow", backdrop: "graphite" },
  "personalised-jewellery": { composition: "pendant", gem: "diamond", metal: "yellow", backdrop: "champagne" },
  "loose-gemstones": { composition: "parcel", gem: "sapphire", shape: "cushion" },
  "loose-diamonds": { composition: "loose", gem: "diamond", shape: "round" },
};

const CATEGORY_COPY: Record<string, [string, string]> = {
  rings: ["Statement and everyday rings", "From architectural solitaires to vivid cocktail rings, each design is built around the character of its gemstone."],
  "engagement-rings": ["A promise, precisely made", "Natural and laboratory-grown diamonds and coloured gemstones — always clearly disclosed, configurable to you."],
  "wedding-bands": ["Bands for a lifetime", "Polished classics and diamond eternity bands, designed to sit beautifully beside an engagement ring."],
  earrings: ["Light, framing the face", "Studs, drops and statement earrings in diamonds and coloured gemstones."],
  necklaces: ["Necklaces of presence", "Rivières, lavalières and heritage-inspired designs."],
  pendants: ["A single, considered stone", "Pendants that let one gemstone speak."],
  bracelets: ["Bracelets for every day", "Fine line and station bracelets in coloured gemstones and gold."],
  bangles: ["Bangles and kadas", "Substantial gold forms for celebration and daily wear."],
  chains: ["Fine gold chains", "Solid 18K chains to wear alone or with a pendant."],
  "tennis-jewellery": ["Lines of light", "Tennis bracelets and necklaces in natural and laboratory-grown diamonds and sapphires."],
  brooches: ["The return of the brooch", "Sculptural brooches to wear on lapels, scarves and hats."],
  cufflinks: ["Quiet confidence", "Gemstone cufflinks in 18K gold."],
  "jewellery-sets": ["Suites and parures", "Coordinated sets, matched stone by stone."],
  "mens-jewellery": ["Men's jewellery", "Signets, bands, chains, kadas and cufflinks."],
  "personalised-jewellery": ["Made personal", "Birthstones and initials, crafted to order."],
  "loose-gemstones": ["Loose gemstones", "Individually selected stones, matched pairs and calibrated parcels for commissions and trade."],
  "loose-diamonds": ["Loose diamonds", "Natural and laboratory-grown diamonds, always clearly separated."],
};

function optionsFor(kind: DemoProduct["config"]) {
  const o: { dimension: OptionDimension; code: string; label: string; priceDelta?: number; leadTimeDays?: number; isDefault?: boolean; excludes?: string[]; swatch?: string }[] = [];
  const sizes = (dflt = "7") => ["5", "6", "7", "8", "9", "10", "11", "12", "13", "14"].forEach((s) => o.push({ dimension: "RING_SIZE", code: s, label: `Size ${s}`, isDefault: s === dflt }));
  const metalColours = () => [["YG", "18K Yellow Gold", "#d4af37"], ["WG", "18K White Gold", "#d3d7dc"], ["RG", "18K Rose Gold", "#d79a83"]].forEach(([c, l, s], i) => o.push({ dimension: "METAL_COLOUR", code: c, label: l, swatch: s, isDefault: i === 0 }));
  if (kind === "solitaire") {
    [["18K_WG", "18K White Gold", 0, 0, "#d3d7dc"], ["18K_YG", "18K Yellow Gold", 0, 0, "#d4af37"], ["18K_RG", "18K Rose Gold", 0, 0, "#d79a83"], ["PT950", "Platinum PT950", 28000, 3, "#e5e4e2"]].forEach(([c, l, p, d, s], i) => o.push({ dimension: "METAL", code: c as string, label: l as string, priceDelta: p as number, leadTimeDays: d as number, swatch: s as string, isDefault: i === 0 }));
    o.push({ dimension: "DIAMOND_TYPE", code: "LAB", label: "Laboratory-grown diamond · 1.50 ct · F · VS1", isDefault: true });
    o.push({ dimension: "DIAMOND_TYPE", code: "NATURAL", label: "Natural diamond · 1.50 ct · G · VS2", priceDelta: 640000, leadTimeDays: 10 });
    [["ROUND", "Round brilliant", 0], ["OVAL", "Oval", -5000], ["CUSHION", "Cushion", -8000], ["EMERALD", "Emerald cut", -10000], ["PEAR", "Pear", -6000]].forEach(([c, l, p], i) => o.push({ dimension: "STONE_SHAPE", code: c as string, label: l as string, priceDelta: p as number, isDefault: i === 0 }));
    o.push({ dimension: "SETTING", code: "CLAW4", label: "Four-claw solitaire", isDefault: true });
    o.push({ dimension: "SETTING", code: "CLAW6", label: "Six-claw solitaire", priceDelta: 4000, excludes: ["EMERALD", "PEAR"] });
    o.push({ dimension: "SETTING", code: "BEZEL", label: "Bezel setting", priceDelta: 6000, leadTimeDays: 2 });
    o.push({ dimension: "SETTING", code: "HIDDEN_HALO", label: "Hidden halo", priceDelta: 18000, leadTimeDays: 4, excludes: ["EMERALD"] });
    sizes();
  }
  if (kind === "birthstone") {
    const stones: [string, string, number][] = [["GARNET", "Garnet · January", 0], ["AMETHYST", "Amethyst · February", 0], ["AQUAMARINE", "Aquamarine · March", 2500], ["DIAMOND_LAB", "Laboratory-grown diamond · April", 14000], ["EMERALD", "Emerald · May", 9000], ["MOONSTONE", "Moonstone · June", 0], ["RUBY", "Ruby · July", 9000], ["PERIDOT", "Peridot · August", 0], ["SAPPHIRE", "Sapphire · September", 8000], ["TOURMALINE", "Pink tourmaline · October", 3000], ["CITRINE", "Citrine · November", 0], ["TANZANITE", "Tanzanite · December", 4000]];
    stones.forEach(([c, l, p], i) => o.push({ dimension: "GEMSTONE", code: c, label: l, priceDelta: p, isDefault: i === 1 }));
    metalColours();
    sizes();
  }
  if (kind === "initial") {
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((L, i) => o.push({ dimension: "VARIATION", code: L, label: `Initial ${L}`, isDefault: i === 0 }));
    metalColours();
  }
  if (kind === "trilogy") {
    [["PT950", "Platinum PT950", 0], ["18K_WG", "18K White Gold", -12000], ["18K_YG", "18K Yellow Gold", -12000]].forEach(([c, l, p], i) => o.push({ dimension: "METAL", code: c as string, label: l as string, priceDelta: p as number, isDefault: i === 0 }));
    sizes();
  }
  return o.map((x, i) => ({ ...x, sortOrder: i }));
}

async function wipe() {
  // Order matters (FKs). Only demonstration/catalogue/content data is removed.
  const t = prisma;
  // Experience platform (user-linked rows here are demonstration data in local environments)
  await t.exhibitionItem.deleteMany(); await t.exhibition.deleteMany(); await t.invitation.deleteMany(); await t.eventRegistration.deleteMany(); await t.houseEvent.deleteMany();
  await t.savedDesign.deleteMany(); await t.challengeProgress.deleteMany(); await t.lessonProgress.deleteMany(); await t.customerAchievement.deleteMany(); await t.experienceEvent.deleteMany();
  await t.membership.deleteMany(); await t.lesson.deleteMany(); await t.challenge.deleteMany(); await t.achievement.deleteMany(); await t.membershipTier.deleteMany();
  await t.customerStory.deleteMany(); await t.aiRequestLog.deleteMany(); await t.styleBoardItem.deleteMany(); await t.styleBoard.deleteMany(); await t.occasion.deleteMany();
  await t.referral.deleteMany(); await t.referralCode.deleteMany(); await t.savedSearch.deleteMany(); await t.productAlert.deleteMany(); await t.savedArticle.deleteMany();
  await t.heirloomItem.deleteMany(); await t.inspectionMedia.deleteMany(); await t.discoveredGem.deleteMany();
  await t.activity.deleteMany(); await t.quotation.deleteMany(); await t.sourcingOption.deleteMany(); await t.sourcingRequest.deleteMany();
  await t.bespokeFile.deleteMany(); await t.bespokeProject.deleteMany(); await t.tradeRequirement.deleteMany(); await t.tradeAccount.deleteMany(); await t.tradeApplication.deleteMany();
  await t.appointment.deleteMany(); await t.conciergeEnquiry.deleteMany(); await t.serviceRecord.deleteMany(); await t.refund.deleteMany(); await t.returnRequest.deleteMany();
  await t.shipment.deleteMany(); await t.paymentEvent.deleteMany(); await t.payment.deleteMany(); await t.orderStatusHistory.deleteMany(); await t.orderItem.deleteMany(); await t.order.deleteMany();
  await t.cartItem.deleteMany(); await t.cart.deleteMany(); await t.wishlistItem.deleteMany(); await t.wishlist.deleteMany(); await t.recentlyViewed.deleteMany(); await t.review.deleteMany();
  await t.inventoryMovement.deleteMany(); await t.inventory.deleteMany(); await t.supplierProduct.deleteMany(); await t.productOption.deleteMany(); await t.productDocument.deleteMany();
  await t.productMedia.deleteMany(); await t.productGemstone.deleteMany(); await t.diamondSpec.deleteMany(); await t.productVerification.deleteMany();
  await t.journalArticle.deleteMany(); await t.product.deleteMany(); await t.category.deleteMany(); await t.collection.deleteMany(); await t.supplier.deleteMany();
  await t.journalCategory.deleteMany(); await t.contentBlock.deleteMany(); await t.faq.deleteMany(); await t.policyPage.deleteMany(); await t.gemstoneGuide.deleteMany();
  await t.notification.deleteMany(); await t.session.deleteMany(); await t.passwordResetToken.deleteMany(); await t.address.deleteMany(); await t.customerProfile.deleteMany();
  await t.auditLog.deleteMany(); await t.outboundMessage.deleteMany(); await t.user.deleteMany(); await t.country.deleteMany(); await t.currency.deleteMany(); await t.siteSetting.deleteMany(); await t.counter.deleteMany();
}

async function main() {
  if ((process.env.APP_ENV === "production" || process.env.NODE_ENV === "production") && process.env.SEED_FORCE !== "1") throw new Error("Refusing to seed demonstration data in production");
  console.log("Seeding VEYRA demonstration data…");
  await wipe();

  // ── Users (staff credentials come from .env; never hard-coded into source)
  const staffPassword = process.env.SEED_STAFF_PASSWORD;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!staffPassword || !adminPassword) throw new Error("Set SEED_ADMIN_PASSWORD and SEED_STAFF_PASSWORD in .env");
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const staffHash = await bcrypt.hash(staffPassword, 12);
  const admin = await prisma.user.create({ data: { email: (process.env.SEED_ADMIN_EMAIL || "admin@veyra.local").toLowerCase(), name: "VEYRA Super Admin", passwordHash: adminHash, role: "SUPER_ADMIN" } });
  const roles = ["PRODUCT_MANAGER", "INVENTORY_MANAGER", "ORDER_MANAGER", "CONCIERGE", "TRADE_MANAGER", "CONTENT_MANAGER", "FINANCE_VIEWER"] as const;
  for (const r of roles) await prisma.user.create({ data: { email: `${r.toLowerCase().replace(/_/g, ".")}@veyra.local`, name: r.split("_").map((w) => w[0] + w.slice(1).toLowerCase()).join(" "), passwordHash: staffHash, role: r } });
  await prisma.user.create({ data: { email: "customer@veyra.local", name: "Demo Customer", passwordHash: staffHash, role: "CUSTOMER", profile: { create: {} } } });

  // ── Markets
  await prisma.country.createMany({ data: [
    { code: "IN", name: "India", currency: "INR", shippingEnabled: true, checkoutEnabled: true, taxLabel: "GST", taxRatePercent: 3, postalPattern: "^[1-9][0-9]{5}$", dutiesNote: null },
    { code: "AE", name: "United Arab Emirates", currency: "AED", dutiesNote: "Import duties and VAT payable by the recipient. International checkout not yet enabled." },
    { code: "GB", name: "United Kingdom", currency: "GBP", dutiesNote: "Import VAT and duties may apply. International checkout not yet enabled." },
    { code: "US", name: "United States", currency: "USD", dutiesNote: "Import duties may apply. International checkout not yet enabled." },
    { code: "SG", name: "Singapore", currency: "SGD", dutiesNote: "GST on imports may apply. International checkout not yet enabled." },
    { code: "FR", name: "France", currency: "EUR", dutiesNote: "Import VAT and duties may apply. International checkout not yet enabled." },
  ] });
  await prisma.currency.createMany({ data: [
    { code: "INR", symbol: "₹", rateFromINR: 1, enabled: true },
    { code: "USD", symbol: "$", rateFromINR: 0.0118, enabled: true },
    { code: "GBP", symbol: "£", rateFromINR: 0.0093, enabled: true },
    { code: "EUR", symbol: "€", rateFromINR: 0.0108, enabled: true },
    { code: "AED", symbol: "AED", rateFromINR: 0.0433, enabled: true },
    { code: "SGD", symbol: "S$", rateFromINR: 0.0156, enabled: false },
  ] });
  await prisma.siteSetting.create({ data: { key: "currencyRatesNote", value: { text: "Indicative display rates entered manually for demonstration — update in Admin › Settings before launch. All payments settle in INR." } } });

  // ── Suppliers (fictional)
  const suppliers = await Promise.all([
    prisma.supplier.create({ data: { name: "[DEMO] Coloured Stone Supplier A", legalName: "Fictional — not a real business", businessType: "Gemstone wholesaler", specialisation: "Emerald, sapphire, ruby", verificationStatus: "UNVERIFIED", isDemo: true, commercialTerms: "Illustrative only" } }),
    prisma.supplier.create({ data: { name: "[DEMO] Diamond Supplier B", legalName: "Fictional — not a real business", businessType: "Diamond manufacturer", specialisation: "Natural and laboratory-grown diamonds", verificationStatus: "UNVERIFIED", isDemo: true } }),
    prisma.supplier.create({ data: { name: "[DEMO] Casting & Setting Workshop C", legalName: "Fictional — not a real business", businessType: "Manufacturing partner", specialisation: "Casting, setting, finishing", verificationStatus: "UNVERIFIED", isDemo: true } }),
  ]);

  // ── Categories & collections
  const catIds: Record<string, string> = {};
  const allCats = [...JEWELLERY_CATEGORIES.map((c, i) => ({ ...c, kind: "JEWELLERY" as const, sort: i })), { slug: "loose-gemstones", name: "Loose Gemstones", kind: "GEMSTONE" as const, sort: 50 }, { slug: "loose-diamonds", name: "Loose Diamonds", kind: "DIAMOND" as const, sort: 60 }];
  for (const c of allCats) {
    const hero = writeArt(`categories/${c.slug}.svg`, { ...CATEGORY_ART[c.slug], width: 1600, height: 1000, seed: c.sort + 900 });
    const [tagline, description] = CATEGORY_COPY[c.slug];
    const row = await prisma.category.create({ data: { slug: c.slug, name: c.name, kind: c.kind, tagline, description, heroImage: hero, sortOrder: c.sort, seoTitle: `${c.name} | VEYRA`, seoDescription: description } });
    catIds[c.slug] = row.id;
  }
  const colIds: Record<string, string> = {};
  for (const [slug, name, description] of COLLECTIONS) colIds[slug] = (await prisma.collection.create({ data: { slug, name, description, featured: true } })).id;

  // ── Gemstone guides
  for (const [i, g] of GEM_GUIDES.entries()) {
    writeArt(`gems/${g.slug}.svg`, { composition: "loose", gem: g.slug, shape: g.slug === "opal" ? "cabochon" : (["emerald", "aquamarine"].includes(g.slug) ? "emerald" : ["ruby", "spinel", "tanzanite"].includes(g.slug) ? "cushion" : "oval"), backdrop: i % 2 ? "ivory" : "onyx", seed: 700 + i });
    await prisma.gemstoneGuide.create({ data: { ...g, sortOrder: i } });
  }

  // ── Products
  let seq = 0;
  for (const p of DEMO_PRODUCTS) {
    seq++;
    const slug = p.name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + p.sku.slice(-4);
    const type = p.type ?? "JEWELLERY";
    const fulfilment = p.fulfilment ?? "READY_STOCK";
    const media = [
      { url: writeArt(`products/${p.sku}-1.svg`, { ...p.art, seed: seq * 3 }), alt: `${p.name} — illustrative render`, label: "Front" },
      { url: writeArt(`products/${p.sku}-2.svg`, { ...p.art, backdrop: p.art.backdrop === "ivory" ? "onyx" : "ivory", seed: seq * 3 + 1 }), alt: `${p.name} on a light backdrop — illustrative render`, label: "Studio" },
      { url: writeArt(`products/${p.sku}-3.svg`, { composition: "loose", gem: p.art.gem ?? "diamond", shape: p.art.shape ?? "round", backdrop: p.art.backdrop ?? "onyx", zoom: 1.15, seed: seq * 3 + 2 }), alt: `${p.name} centre stone detail — illustrative render`, label: "Detail" },
    ];
    const gemsText = (p.gems ?? []).flatMap((g) => [g.variety, g.species, g.colour, g.shape, g.treatment]);
    const dText = p.diamond ? [p.diamond.origin === "LAB_GROWN" ? "laboratory-grown lab grown diamond" : "natural diamond", p.diamond.shape, p.diamond.fancy] : [];
    const prod = await prisma.product.create({
      data: {
        sku: p.sku, slug, name: p.name, type, status: "PUBLISHED", isDemo: true, categoryId: catIds[p.cat], collectionId: p.collection ? colIds[p.collection] : undefined,
        shortDescription: p.short, description: p.desc, price: p.price, compareAtPrice: p.compareAt, costPrice: p.cost, manufacturingCost: type === "JEWELLERY" && p.cost ? Math.round(p.cost * 0.18) : undefined,
        fulfilment, dispatchDaysMin: fulfilment === "MADE_TO_ORDER" ? 21 : fulfilment === "SOURCED_ON_REQUEST" ? 30 : 2, dispatchDaysMax: fulfilment === "MADE_TO_ORDER" ? 35 : fulfilment === "SOURCED_ON_REQUEST" ? 60 : 5,
        isOneOfOne: fulfilment === "ONE_OF_ONE", configurable: !!p.config, ...p.flags,
        metalType: p.metal?.[0], metalPurity: p.metal?.[1], metalColour: p.metal?.[2], metalWeightG: p.metal?.[3],
        style: p.style, occasion: p.occasion, ringSizes: p.sizes, dimensions: p.dims,
        careInstructions: type === "JEWELLERY" ? "Store separately in the VEYRA pouch. Clean with lukewarm water, mild soap and a soft brush. Avoid ultrasonic cleaning for emerald, opal, tanzanite and treated stones." : "Store in the supplied gem paper or box, away from harder stones. Handle with tweezers or by the girdle.",
        warranty: type === "JEWELLERY" ? "Manufacturing warranty per VEYRA Warranty Policy (template — terms to be confirmed)." : null,
        returnable: !p.config && fulfilment !== "MADE_TO_ORDER", returnWindowDays: !p.config && fulfilment !== "MADE_TO_ORDER" ? 15 : 0,
        seoTitle: `${p.name} | VEYRA`, seoDescription: p.short,
        searchText: [p.name, p.sku, p.short, p.desc, p.metal?.join(" "), p.style, p.occasion, p.cat.replace(/-/g, " "), ...gemsText, ...dText, p.flags?.mens ? "mens men's" : "", p.flags?.bridal ? "bridal wedding engagement" : ""].filter(Boolean).join(" "),
        publishedAt: new Date(Date.now() - (DEMO_PRODUCTS.length - seq) * 3600_000 * 6),
        media: { create: media.map((m, i) => ({ ...m, sortOrder: i, illustrative: true, captureType: "ILLUSTRATION" })) },
        gemstones: p.gems ? { create: p.gems.map((g) => ({
          role: g.role ?? (type === "JEWELLERY" ? "CENTRE" : "LOOSE"), species: g.species, variety: g.variety, colour: g.colour, shape: g.shape, form: g.form ?? "FACETED", grouping: g.grouping ?? "SINGLE",
          pieces: g.pieces ?? 1, caratWeight: g.carat, dimensionsMm: g.dims, clarity: g.clarity, calibrated: g.calibrated ?? false, isLabGrown: g.labGrown ?? false,
          treatment: g.treatment ?? (g.variety === "Diamond" ? null : "Not yet assessed"), treatmentBasis: g.treatment ? "Seller disclosure — demonstration data, not independently verified" : "Not assessed",
          origin: g.origin ?? "Not stated", originBasis: g.origin?.startsWith("Seller estimate") ? "Seller estimate (unverified)" : "Unknown", rarity: g.rarity,
        })) } : undefined,
        diamond: p.diamond ? { create: { origin: p.diamond.origin, growthMethod: p.diamond.growth, shape: p.diamond.shape, caratWeight: p.diamond.carat, colourGrade: p.diamond.colour, fancyColour: p.diamond.fancy, clarityGrade: p.diamond.clarity, cutGrade: p.diamond.cut, totalDiamondCarat: p.diamond.total } } : undefined,
        documents: { create: [{ type: "CARE_GUIDE", title: "VEYRA Care Guide", url: "/policies/jewellery-care", issuer: "VEYRA", isIndependent: false }] },
        options: p.config ? { create: optionsFor(p.config) } : undefined,
        verification: { create: { notes: "Demonstration product — no inspection, documentation or certificate review has been performed." } },
        inventory: { create: fulfilment === "MADE_TO_ORDER" || fulfilment === "SOURCED_ON_REQUEST" ? { ownership: "MADE_TO_ORDER", onHand: 0 } : { ownership: p.ownership ?? "OWNED", onHand: p.stock ?? 1, location: "[DEMO] Vault A", receivedAt: new Date(Date.now() - (seq * 7 % 200) * 864e5), lowStockThreshold: 1 } },
        supplierLinks: { create: [{ supplierId: type === "LOOSE_DIAMOND" || (p.diamond && !p.gems) ? suppliers[1].id : type === "LOOSE_GEMSTONE" ? suppliers[0].id : suppliers[2].id, costPrice: p.cost, leadTimeDays: 14, supplierRef: `[DEMO]-${p.sku}` }] },
      },
    });
    if (fulfilment !== "MADE_TO_ORDER" && fulfilment !== "SOURCED_ON_REQUEST") await prisma.inventoryMovement.create({ data: { productId: prod.id, type: "RECEIVE", quantity: p.stock ?? 1, reason: "Demonstration stock (seed)", actorId: admin.id } });
  }

  // ── Journal
  const jc: Record<string, string> = {};
  for (const [slug, name] of JOURNAL_CATEGORIES) jc[slug] = (await prisma.journalCategory.create({ data: { slug, name } })).id;
  for (const [i, a] of ARTICLES.entries()) {
    const cover = writeArt(`journal/${a.slug}.svg`, { ...(a.art as ArtSpec), width: 1600, height: 1000, seed: 500 + i });
    const related = await prisma.product.findMany({ where: { searchText: { contains: a.tags[a.tags.length - 1], mode: "insensitive" } }, take: 3, select: { id: true } });
    await prisma.journalArticle.create({ data: { slug: a.slug, title: a.title, excerpt: a.excerpt, body: a.body, coverImage: cover, categoryId: jc[a.category], tags: a.tags, status: "PUBLISHED", publishedAt: new Date(Date.now() - i * 5 * 864e5), readMinutes: a.read, seoTitle: `${a.title} | VEYRA Journal`, seoDescription: a.excerpt, products: { connect: related } } });
  }

  // ── Policies, FAQs, CMS
  for (const [slug, title] of POLICIES) await prisma.policyPage.create({ data: { slug, title, body: POLICY_BODIES[slug], requiresLegalReview: slug !== "jewellery-care" } });
  await prisma.faq.createMany({ data: FAQS.map(([category, question, answer], i) => ({ category, question, answer, sortOrder: i })) });
  writeArt("home/hero-fallback.svg", { composition: "loose", gem: "emerald", shape: "emerald", width: 1600, height: 1000, backdrop: "onyx", seed: 999 });
  writeArt("home/atelier.svg", { composition: "brooch", gem: "sapphire", metal: "white", backdrop: "champagne", width: 1200, height: 1400, seed: 990 });
  writeArt("home/sourcing.svg", { composition: "parcel", gem: "tourmaline", shape: "oval", backdrop: "ivory", width: 1200, height: 1400, seed: 991 });
  writeArt("home/bridal.svg", { composition: "halo", gem: "diamond", shape: "oval", metal: "white", backdrop: "graphite", width: 1200, height: 1400, seed: 992 });
  writeArt("home/high-jewellery.svg", { composition: "necklace", gem: "emerald", shape: "pear", metal: "yellow", backdrop: "emerald", width: 1600, height: 1000, seed: 993 });
  writeArt("home/trade.svg", { composition: "parcel", gem: "peridot", shape: "round", backdrop: "graphite", width: 1600, height: 1000, seed: 994 });
  await prisma.contentBlock.createMany({ data: [
    { placement: "HOME_HERO", title: "The Art of the Extraordinary.", subtitle: "Exceptional gemstones. Distinctive jewellery. Crafted around you.", ctaLabel: "Explore the Collections", ctaHref: "/jewellery", body: "Discover Gemstones|/gemstones", sortOrder: 0 },
    { placement: "HOME_EDITORIAL", title: "Bespoke Atelier", subtitle: "Designed with you, made for you", body: "Share an idea, a stone or an occasion. Our atelier guides you from first sketch to finished piece — with your approval at every stage.", image: "/media/home/atelier.svg", ctaLabel: "Begin a commission", ctaHref: "/bespoke", sortOrder: 1 },
    { placement: "HOME_EDITORIAL", title: "Gemstone Sourcing", subtitle: "The stone you have in mind", body: "Specific colour, matched pairs, calibrated parcels or a rare variety — describe it and we will propose options before anything is procured.", image: "/media/home/sourcing.svg", ctaLabel: "Request a gemstone", ctaHref: "/sourcing", sortOrder: 2 },
    { placement: "HOME_EDITORIAL", title: "Engagement & Bridal", subtitle: "A promise, precisely made", body: "Natural and laboratory-grown diamonds — never confused, always disclosed — and coloured gemstones configured to you.", image: "/media/home/bridal.svg", ctaLabel: "Explore bridal", ctaHref: "/engagement-bridal", sortOrder: 3 },
    { placement: "HOME_PROMO", title: "High Jewellery", subtitle: "One of one", body: "Singular creations built around exceptional stones. Private viewings by appointment.", image: "/media/home/high-jewellery.svg", ctaLabel: "View High Jewellery", ctaHref: "/high-jewellery", sortOrder: 4 },
  ] });
  // ── Experience platform: tiers, Academy, challenges, achievements, events, exhibition (demonstration)
  for (const t of TIERS) await prisma.membershipTier.create({ data: t });
  for (const [i, l] of LESSONS.entries()) await prisma.lesson.create({ data: { ...l, sortOrder: i } });
  for (const [i, c] of CHALLENGES.entries()) await prisma.challenge.create({ data: { ...c, sortOrder: i } });
  for (const [i, a] of ACHIEVEMENTS.entries()) await prisma.achievement.create({ data: { ...a, sortOrder: i } });
  for (const { inDays, ...e } of EVENTS) await prisma.houseEvent.create({ data: { ...e, startsAt: new Date(Date.now() + inDays * 864e5) } });
  let theatre = await prisma.product.findMany({ where: { highJewellery: true }, take: 4, select: { id: true, name: true } });
  if (!theatre.length) theatre = await prisma.product.findMany({ orderBy: { price: "desc" }, take: 4, select: { id: true, name: true } });
  await prisma.exhibition.create({ data: { slug: "the-colour-of-light", title: "The Colour of Light", subtitle: "[DEMO] A virtual exhibition", intro: "A demonstration exhibition assembled from catalogue pieces to show how VEYRA presents virtual exhibitions. Imagery is illustrative.", theme: "GALLERY", published: true, isDemo: true,
    items: { create: theatre.map((p, i) => ({ productId: p.id, title: p.name, body: "Shown as part of a demonstration exhibition. Open the piece for its full, disclosed specification.", sortOrder: i })) } } });
  console.log(`Seeded ${DEMO_PRODUCTS.length} demonstration products, ${ARTICLES.length} articles, ${GEM_GUIDES.length} gemstone guides.`);
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });

export type _Unused = Prisma.InputJsonValue;

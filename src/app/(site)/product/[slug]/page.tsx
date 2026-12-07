import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getProductBySlug, relatedProducts } from "@/lib/catalog";
import { wishlistProductIds } from "@/lib/cart";
import { availabilityLabel, availableQty, isStockTracked } from "@/lib/inventory";
import { toMinor } from "@/lib/money";
import { GEM_COLOURS } from "@/lib/art";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { ProductInteractive, type PanelProduct } from "@/components/product/product-interactive";
import { ProductGrid } from "@/components/product/product-card";
import { RecordView } from "@/components/product/record-view";
import { ProductExtras } from "@/components/product/product-extras";
import { Breadcrumbs, DemoNotice, Eyebrow, StatusPill } from "@/components/ui/primitives";
import { human } from "@/lib/status";
import type { CheckState } from "@prisma/client";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Not found" };
  return {
    title: p.seoTitle?.replace(" | VEYRA", "") ?? p.name, description: p.seoDescription ?? p.shortDescription ?? undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.shortDescription ?? undefined, images: p.media.filter((m) => m.type === "IMAGE").slice(0, 1).map((m) => m.url), type: "website" },
    robots: p.isDemo ? { index: false, follow: true } : undefined,
  };
}

const COMPOSITION_BY_CAT: Record<string, string> = { "engagement-rings": "solitaire", rings: "solitaire", "personalised-jewellery": "solitaire", pendants: "pendant", earrings: "earrings", "wedding-bands": "band" };

export default async function ProductPage({ params, searchParams }: P) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const user = await getCurrentUser();
  const p = await getProductBySlug(slug, { preview: preview === "1" && isStaff(user?.role) });
  if (!p) notFound();
  const [related, wishlist, reviews] = await Promise.all([relatedProducts(p), wishlistProductIds(), prisma.review.findMany({ where: { productId: p.id, status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } })]);
  const [boards, alerts] = user ? await Promise.all([prisma.styleBoard.findMany({ where: { userId: user.id }, select: { id: true, name: true }, orderBy: { createdAt: "desc" } }), prisma.productAlert.findMany({ where: { userId: user.id, productId: p.id }, select: { kind: true } })]) : [[], []];
  const earlyAccess = p.earlyAccessUntil && p.earlyAccessUntil > new Date() ? p.earlyAccessUntil : null;
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const centre = p.gemstones.find((g) => g.role !== "ACCENT") ?? p.gemstones[0];
  const gemKey = centre ? centre.variety.toLowerCase() : p.diamond ? (p.diamond.fancyColour ? "yellow diamond" : "diamond") : null;
  const gemColour = (p.type !== "JEWELLERY" && gemKey && GEM_COLOURS[gemKey]) || null;
  const isPersonalisedPendant = p.options.some((o) => o.dimension === "VARIATION");
  const panel: PanelProduct = {
    id: p.id, name: p.name, sku: p.sku, priceMinor: toMinor(p.price), compareAtMinor: p.compareAtPrice ? toMinor(p.compareAtPrice) : null, isOneOfOne: p.isOneOfOne,
    fulfilment: p.fulfilment, dispatchMin: p.dispatchDaysMin, dispatchMax: p.dispatchDaysMax,
    availability: availabilityLabel(p.fulfilment, p.inventory, { min: p.dispatchDaysMin, max: p.dispatchDaysMax }), availableQty: availableQty(p.inventory), stockTracked: isStockTracked(p.fulfilment),
    ringSizes: p.ringSizes ? p.ringSizes.split(",").map((s) => s.trim()) : null,
    options: p.configurable ? p.options.map((o) => ({ dimension: o.dimension, code: o.code, label: o.label, priceDeltaMinor: toMinor(o.priceDelta), leadTimeDays: o.leadTimeDays, available: o.available, isDefault: o.isDefault, excludes: o.excludes, swatch: o.swatch })) : [],
    previewBase: p.configurable ? { c: isPersonalisedPendant ? "pendant" : COMPOSITION_BY_CAT[p.category.slug] ?? "solitaire", g: gemKey ?? "diamond", s: "round", m: p.metalColour === "White" ? "white" : p.metalColour === "Rose" ? "rose" : "yellow" } : null,
    returnable: p.returnable, returnWindowDays: p.returnWindowDays, category: p.category.name, isDemo: p.isDemo,
  };

  const spec: [string, string | null | undefined][] = [
    ["Product ID", p.sku], ["Category", p.category.name], ["Collection", p.collection?.name],
    ["Metal", p.metalType ? `${p.metalPurity ?? ""} ${p.metalColour ?? ""} ${p.metalType}`.replace(/\s+/g, " ").trim() : null],
    ["Approx. metal weight", p.metalWeightG ? `${Number(p.metalWeightG)} g` : null], ["Dimensions", p.dimensions], ["Style", p.style],
    ["Fulfilment", human(p.fulfilment)], ["Dispatch estimate", `${p.dispatchDaysMin}–${p.dispatchDaysMax} days`],
  ];
  const verification = p.verification;
  const checks: [string, CheckState | undefined][] = [["Internal inspection", verification?.inspection], ["Documentation", verification?.documentation], ["Treatment disclosure", verification?.treatmentDisclosure], ["Specification review", verification?.specificationReview], ["Image review", verification?.imageReview], ["Certificate review", verification?.certificateReview]];
  const passed = checks.filter(([, s]) => s === "PASSED").length;
  const independentDocs = p.documents.filter((d) => d.isIndependent);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.shortDescription, image: p.media.filter((m) => m.type === "IMAGE").map((m) => `${env.appUrl}${m.url}`), brand: { "@type": "Brand", name: "VEYRA" },
    offers: { "@type": "Offer", priceCurrency: "INR", price: Number(p.price), availability: panel.availability.state === "unavailable" ? "https://schema.org/OutOfStock" : panel.availability.state === "in_stock" ? "https://schema.org/InStock" : "https://schema.org/PreOrder", url: `${env.appUrl}/product/${p.slug}` },
    ...(reviews.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(avgRating.toFixed(1)), reviewCount: reviews.length } } : {}),
  };

  return (
    <>
      <RecordView productId={p.id} sku={p.sku} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="container-luxe pb-24 pt-8 lg:pb-16">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: p.type === "JEWELLERY" ? "Jewellery" : p.type === "LOOSE_DIAMOND" ? "Diamonds" : "Gemstones", href: p.type === "JEWELLERY" ? "/jewellery" : p.type === "LOOSE_DIAMOND" ? "/diamonds" : "/gemstones/loose" }, ...(p.type === "JEWELLERY" ? [{ label: p.category.name, href: `/jewellery/${p.category.slug}` }] : []), { label: p.name }]} />
        {p.status !== "PUBLISHED" && <p className="mt-4 bg-champagne-200 px-4 py-2 text-[13px]">Staff preview — this product is {p.status.toLowerCase()} and not visible to customers.</p>}
        {p.isDemo && <DemoNotice className="mt-6" />}
        <div className="mt-8"><ProductInteractive p={panel} media={p.media.map((m) => ({ url: m.url, alt: m.alt, label: m.label, type: m.type, illustrative: m.illustrative }))} gemColour={gemColour} inWishlist={wishlist.includes(p.id)} /></div>
        {earlyAccess && <p className="mt-6 border border-champagne/50 bg-champagne-200/30 px-4 py-3 text-[13px]" data-testid="early-access">Privé early access: this piece can be reserved by Privé and Maison members until {earlyAccess.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}, then opens to everyone. <Link href="/private-client" className="underline">About membership</Link></p>}
        <div className="lg:ml-[58.33%] lg:pl-10"><ProductExtras productId={p.id} slug={p.slug} signedIn={!!user} boards={boards} alerts={alerts.map((a) => a.kind)} soldOut={panel.availability.state === "unavailable"} /></div>
      </div>

      <section className="border-t border-ivory-200 bg-white">
        <div className="container-luxe grid gap-14 py-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>The piece</Eyebrow>
            <p className="mt-4 font-serif text-2xl leading-snug">{p.shortDescription}</p>
            <p className="mt-5 text-[15px] leading-relaxed text-graphite">{p.description}</p>
          </div>
          <div className="lg:col-span-7">
            <h2 className="font-serif text-3xl">Specifications</h2>
            <dl className="mt-6 grid grid-cols-1 border-t border-ivory-200 text-[14px] sm:grid-cols-2">
              {spec.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-ivory-200 py-3 sm:pr-6"><dt className="text-graphite-500">{k}</dt><dd className="text-right">{v}</dd></div>)}
            </dl>
            {p.gemstones.map((g) => (
              <div key={g.id} className="mt-8" data-testid="gem-spec">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.18em] text-graphite-600">{g.role === "ACCENT" ? "Accent stones" : g.role === "LOOSE" ? "Gemstone" : "Centre gemstone"} · {g.variety}</h3>
                <dl className="mt-3 grid grid-cols-1 border-t border-ivory-200 text-[14px] sm:grid-cols-2">
                  {([["Species", g.species], ["Variety", g.variety], ["Colour", g.colour], ["Shape / cut", g.shape], ["Cut style", human(g.form)], ["Carat weight", g.caratWeight ? `${Number(g.caratWeight)} ct${g.pieces > 1 ? ` total (${g.pieces} pcs)` : ""}` : null], ["Dimensions", g.dimensionsMm], ["Clarity", g.clarity], ["Grouping", g.grouping !== "SINGLE" ? human(g.grouping) : null], ["Calibrated", g.calibrated ? "Yes" : null], ["Natural / laboratory-grown", g.variety === "Diamond" ? null : g.isLabGrown ? "Laboratory-grown" : "Natural (as described)"], ["Treatment", g.treatment], ["Treatment basis", g.treatmentBasis], ["Origin", g.origin && g.origin !== "Not stated" ? g.origin : "Not stated"], ["Origin basis", g.origin && g.origin !== "Not stated" ? g.originBasis : null]] as [string, string | null | undefined][]).filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-ivory-200 py-3 sm:pr-6"><dt className="text-graphite-500">{k}</dt><dd className="text-right">{v}</dd></div>)}
                </dl>
              </div>
            ))}
            {p.diamond && (
              <div className="mt-8" data-testid="diamond-spec">
                <h3 className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-graphite-600">Diamonds <StatusPill tone={p.diamond.origin === "NATURAL" ? "gold" : "neutral"}>{p.diamond.origin === "NATURAL" ? "Natural" : "Laboratory-grown"}</StatusPill></h3>
                <dl className="mt-3 grid grid-cols-1 border-t border-ivory-200 text-[14px] sm:grid-cols-2">
                  {([["Origin", p.diamond.origin === "NATURAL" ? "Natural diamond" : `Laboratory-grown diamond${p.diamond.growthMethod ? ` (${p.diamond.growthMethod})` : ""}`], ["Shape", p.diamond.shape], ["Carat weight", `${Number(p.diamond.caratWeight)} ct`], ["Total diamond weight", p.diamond.totalDiamondCarat ? `${Number(p.diamond.totalDiamondCarat)} ct` : null], ["Colour", p.diamond.fancyColour ?? p.diamond.colourGrade], ["Clarity", p.diamond.clarityGrade], ["Cut", p.diamond.cutGrade], ["Grading basis", independentDocs.length ? "Independent grading report (see documentation)" : "Seller description — no independent report attached"]] as [string, string | null | undefined][]).filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-ivory-200 py-3 sm:pr-6"><dt className="text-graphite-500">{k}</dt><dd className="text-right">{v}</dd></div>)}
                </dl>
              </div>
            )}
            {p.configurable && !p.diamond && p.gemstones.length === 0 && <p className="mt-6 text-[14px] text-graphite-500">Centre stone specification is determined by your configuration and confirmed in writing before manufacture.</p>}
          </div>
        </div>
      </section>

      <section className="border-t border-ivory-200">
        <div className="container-luxe grid gap-12 py-16 lg:grid-cols-2">
          <div id="verified">
            <Eyebrow>VEYRA Verified</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl">Recorded checks for this piece</h2>
            <p className="mt-3 text-[14px] text-graphite-500">Internal checks recorded by VEYRA. These are not independent laboratory certification. Only checks with recorded evidence are shown as passed.</p>
            <ul className="mt-6 divide-y divide-ivory-200 border-y border-ivory-200" data-testid="verified-panel">
              {checks.map(([k, s]) => <li key={k} className="flex items-center justify-between py-3 text-[14px]"><span>{k}</span><StatusPill tone={s === "PASSED" ? "good" : s === "FAILED" ? "bad" : s === "NOT_APPLICABLE" ? "neutral" : "warn"}>{s === "PASSED" ? "Recorded" : s === "NOT_APPLICABLE" ? "Not applicable" : s === "FAILED" ? "Issue noted" : "Pending"}</StatusPill></li>)}
            </ul>
            <p className="mt-3 text-[12px] text-graphite-500">{passed} of {checks.length} checks recorded.{verification?.notes ? ` Note: ${verification.notes}` : ""}</p>
          </div>
          <div>
            <Eyebrow>Documentation</Eyebrow>
            <h2 className="mt-3 font-serif text-3xl">Certificates &amp; documents</h2>
            <ul className="mt-6 divide-y divide-ivory-200 border-y border-ivory-200" data-testid="documents">
              {p.documents.map((d) => (
                <li key={d.id} className="flex items-start justify-between gap-4 py-3 text-[14px]">
                  <div><p>{d.title}</p><p className="text-[12px] text-graphite-500">{d.isIndependent ? `Independent report · ${d.issuer}${d.reportNumber ? ` · No. ${d.reportNumber}` : ""}` : `Issued by ${d.issuer ?? "VEYRA"} · not an independent certification`}</p></div>
                  {d.url && <Link href={d.url} className="shrink-0 text-[12px] underline">View</Link>}
                </li>
              ))}
              {independentDocs.length === 0 && <li className="py-3 text-[14px] text-graphite-500">No independent laboratory report is attached to this listing. Ask Concierge whether one can be obtained before purchase.</li>}
            </ul>
            <p className="mt-6 text-[13px]"><Link href={`/passport/${p.sku}`} className="underline">View VEYRA Passport</Link> — this piece&apos;s digital record.</p>
          </div>
        </div>
      </section>

      <section className="border-t border-ivory-200 bg-ivory-100">
        <div className="container-luxe py-14">
          <div className="mx-auto max-w-3xl divide-y divide-ivory-300 border-y border-ivory-300">
            {([
              ["Treatment disclosure", p.gemstones.length ? p.gemstones.map((g) => `${g.variety}: ${g.treatment ?? "Not assessed"} (${g.treatmentBasis ?? "basis not recorded"}).`).join(" ") : p.diamond ? `${p.diamond.origin === "NATURAL" ? "Natural" : "Laboratory-grown"} diamond. Any known treatments are disclosed here; none are recorded for this listing.` : "This piece contains no gemstones requiring treatment disclosure."],
              ["Craftsmanship", "Each VEYRA piece is finished and inspected against its specification before dispatch. Bespoke and made-to-order pieces are crafted only after your order or approval is confirmed."],
              ["Shipping", "Fully insured shipping within India with signature on delivery. International delivery is currently available only through VEYRA Concierge."],
              ["Returns", p.returnable ? `Eligible for return within ${p.returnWindowDays} days of delivery in original condition with all documentation, subject to inspection.` : "This piece is made to order or personalised and is not eligible for return unless faulty."],
              ["Warranty", p.warranty ?? "See the VEYRA Warranty Policy."],
              ["Jewellery care", p.careInstructions ?? "See our care guide."],
            ] as [string, string][]).map(([t, body]) => (
              <details key={t} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-serif text-xl">{t}<span className="text-champagne-700 transition-transform group-open:rotate-45">+</span></summary>
                <p className="mt-3 text-[14px] leading-relaxed text-graphite">{body}</p>
              </details>
            ))}
          </div>
          {p.reviews.length > 0 && (
            <div className="mx-auto mt-14 max-w-3xl">
              <h2 className="font-serif text-3xl">Client reviews</h2>
              {p.reviews.map((r) => <div key={r.id} className="border-b border-ivory-300 py-5"><p className="text-champagne-700">{"★".repeat(r.rating)}</p><p className="mt-1 font-semibold">{r.title}</p><p className="mt-1 text-[14px] text-graphite">{r.body}</p><p className="mt-1 text-[12px] text-graphite-500">{r.user.name}{r.verifiedPurchase ? " · Verified purchase" : ""}</p></div>)}
            </div>
          )}
        </div>
      </section>

      <section className="container-luxe border-t border-ivory-200 py-14" aria-labelledby="reviews-h" data-testid="reviews">
        <h2 id="reviews-h" className="font-serif text-3xl">Client reviews</h2>
        {reviews.length ? <>
          <p className="mt-2 text-[13.5px] text-graphite-600">{avgRating.toFixed(1)} out of 5 · {reviews.length} review{reviews.length === 1 ? "" : "s"} from verified purchases, published after moderation.</p>
          <ul className="mt-6 grid gap-6 md:grid-cols-2">{reviews.map((r) => <li key={r.id} className="border border-ivory-200 p-5"><p className="text-champagne-700" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}<span className="text-ivory-300">{"★".repeat(5 - r.rating)}</span></p><p className="mt-2 font-medium">{r.title}</p><p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-graphite-700">{r.body}</p><p className="mt-3 text-[11.5px] text-graphite-500">{r.user.name.split(" ")[0]} · {r.verifiedPurchase ? "Verified purchase" : "Customer"} · {r.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p></li>)}</ul>
        </> : <p className="mt-2 text-[13.5px] text-graphite-500">No reviews yet. Reviews are accepted only from clients who have received this piece.</p>}
      </section>

      {related.length > 0 && (
        <section className="container-luxe py-16">
          <h2 className="mb-10 font-serif text-4xl">You may also consider</h2>
          <ProductGrid items={related} wishlist={wishlist} />
        </section>
      )}
    </>
  );
}

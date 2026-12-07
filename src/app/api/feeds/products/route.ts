import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { availabilityLabel } from "@/lib/inventory";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/**
 * Product feed (Google Merchant Center RSS 2.0 format; usable by other shopping channels).
 * Only published, real products are included. Demonstration products are excluded — outside production they can be
 * included for testing with ?demo=1, and are then marked "[DEMO]" in the title.
 */
export async function GET(req: NextRequest) {
  const includeDemo = !env.isProd && req.nextUrl.searchParams.get("demo") === "1";
  const base = env.appUrl.replace(/\/$/, "");
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED", ...(includeDemo ? {} : { isDemo: false }) },
    include: { category: { select: { name: true } }, inventory: true, media: { where: { type: "IMAGE" }, orderBy: { sortOrder: "asc" }, take: 4 } },
    orderBy: { publishedAt: "desc" },
    take: 5000,
  });
  const items = products.filter((p) => p.media.length).map((p) => {
    const a = availabilityLabel(p.fulfilment, p.inventory, { min: p.dispatchDaysMin, max: p.dispatchDaysMax });
    const availability = a.state === "unavailable" ? "out_of_stock" : a.state === "in_stock" ? "in_stock" : "preorder";
    const abs = (u: string) => (u.startsWith("http") ? u : `${base}${u}`);
    const [first, ...more] = p.media;
    const price = p.compareAtPrice ? Number(p.compareAtPrice) : Number(p.price);
    return [
      "<item>",
      `<g:id>${esc(p.sku)}</g:id>`,
      `<title>${esc(`${p.isDemo ? "[DEMO] " : ""}${p.name}`)}</title>`,
      `<description>${esc(p.shortDescription ?? p.name)}</description>`,
      `<link>${esc(`${base}/product/${p.slug}`)}</link>`,
      `<g:image_link>${esc(abs(first.url))}</g:image_link>`,
      ...more.map((m) => `<g:additional_image_link>${esc(abs(m.url))}</g:additional_image_link>`),
      `<g:price>${price.toFixed(2)} INR</g:price>`,
      p.compareAtPrice ? `<g:sale_price>${Number(p.price).toFixed(2)} INR</g:sale_price>` : "",
      `<g:availability>${availability}</g:availability>`,
      `<g:brand>VEYRA</g:brand>`,
      `<g:condition>new</g:condition>`,
      `<g:identifier_exists>no</g:identifier_exists>`,
      `<g:product_type>${esc(p.category.name)}</g:product_type>`,
      p.metalType ? `<g:material>${esc([p.metalPurity, p.metalColour, p.metalType].filter(Boolean).join(" "))}</g:material>` : "",
      "</item>",
    ].filter(Boolean).join("");
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>VEYRA</title><link>${esc(base)}</link><description>VEYRA product feed${includeDemo ? " (includes demonstration products — not for submission)" : ""}</description>${items.join("")}</channel></rss>`;
  return new NextResponse(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}

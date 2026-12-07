import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = env.appUrl.replace(/\/$/, "");
  // Outside production, discourage all indexing.
  if (!env.isProd) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/cart", "/order", "/api", "/wishlist", "/search"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}

import type { NextConfig } from "next";

// Headers are computed when the app is built: build with APP_ENV=production for the production policy.
const isProd = process.env.APP_ENV ? process.env.APP_ENV === "production" : process.env.NODE_ENV === "production";
const isDev = process.env.NODE_ENV !== "production";
const mediaHost = (() => { try { return process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL).origin : ""; } catch { return ""; } })();
const razorpay = "https://checkout.razorpay.com https://api.razorpay.com https://*.razorpay.com";

// Next.js inlines small bootstrap scripts, so script-src needs 'unsafe-inline' unless nonce-based CSP is adopted.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${razorpay}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${mediaHost} https://*.razorpay.com`.trim(),
  `media-src 'self' blob: ${mediaHost}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${razorpay}${isDev ? " ws: wss:" : ""}`,
  `frame-src ${razorpay}`,
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\")" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // HSTS only in production (HTTPS). Add "preload" only after the final domain is decided.
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { dangerouslyAllowSVG: true, contentDispositionType: "attachment", contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;" },
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};
export default nextConfig;

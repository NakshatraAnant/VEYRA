"use client";
// Consent-aware analytics event bus. Events are only forwarded when the visitor has opted in.
export type AnalyticsEvent =
  | "page_view" | "product_view" | "search" | "filter_used" | "wishlist_add" | "add_to_cart"
  | "checkout_started" | "purchase_confirmed" | "enquiry_submitted" | "consultation_booked" | "product_quick_view";

export function getConsent(): { analytics: boolean; marketing: boolean } | null {
  try { const v = localStorage.getItem("veyra_consent"); return v ? JSON.parse(v) : null; } catch { return null; }
}

export function track(event: AnalyticsEvent, props: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const consent = getConsent();
  if (!consent?.analytics) return;
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...props, ts: Date.now() });
  if (process.env.NODE_ENV !== "production") console.debug("[analytics]", event, props);
}

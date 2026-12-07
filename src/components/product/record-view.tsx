"use client";
import { useEffect } from "react";
import { recordView } from "@/app/actions/cart";
import { track } from "@/lib/analytics";

export function RecordView({ productId, sku }: { productId: string; sku: string }) {
  useEffect(() => { recordView(productId).catch(() => {}); track("product_view", { sku }); }, [productId, sku]);
  return null;
}

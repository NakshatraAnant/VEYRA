"use client";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { toggleWishlist } from "@/app/actions/cart";
import { HeartIcon } from "@/components/site/icons";
import { track } from "@/lib/analytics";

export function WishlistButton({ productId, initial, className, withLabel }: { productId: string; initial: boolean; className?: string; withLabel?: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      disabled={pending}
      data-testid="wishlist-toggle"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); start(async () => { const r = await toggleWishlist(productId); if (r.ok) { setOn(r.inWishlist); window.dispatchEvent(new CustomEvent("veyra:wishlist", { detail: r.count })); if (r.inWishlist) track("wishlist_add", { productId }); } }); }}
      className={clsx("inline-flex items-center gap-2 transition-colors", on ? "text-champagne-700" : "", className)}
    >
      <HeartIcon filled={on} />
      {withLabel && <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">{on ? "Saved" : "Wishlist"}</span>}
    </button>
  );
}

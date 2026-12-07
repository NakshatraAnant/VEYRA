import Link from "next/link";
import clsx from "clsx";
import type { ProductCardData } from "@/lib/catalog";
import { Price } from "@/components/ui/price";
import { WishlistButton } from "./wishlist-button";
import { QuickView } from "./quick-view";

export function ProductCard({ p, wished, priority, tone = "light" }: { p: ProductCardData; wished: boolean; priority?: boolean; tone?: "light" | "dark" }) {
  return (
    <article className="group relative" data-testid="product-card">
      <Link href={`/product/${p.slug}`} className="block" aria-label={p.name}>
        <div className="relative aspect-[4/5] overflow-hidden bg-onyx-800">
          {p.image && <img src={p.image} alt={p.alt} loading={priority ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] ease-(--ease-luxe) group-hover:scale-[1.04]" />}
          {p.image2 && <img src={p.image2} alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" />}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {p.badges.slice(0, 2).map((b) => <span key={b} className="bg-ivory-50/90 px-2 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-onyx">{b}</span>)}
          </div>
          {p.isDemo && <span className="absolute bottom-3 left-3 bg-onyx/70 px-2 py-1 text-[9px] uppercase tracking-[0.16em] text-ivory/80">Demo</span>}
        </div>
      </Link>
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5] [&>button]:pointer-events-auto"><QuickView p={p} /></div>
      <WishlistButton productId={p.id} initial={wished} className={clsx("absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-ivory-50/85 backdrop-blur hover:bg-ivory-50", "text-onyx")} />
      <div className="pt-4">
        <p className={clsx("text-[10.5px] uppercase tracking-[0.2em]", tone === "dark" ? "text-ivory/50" : "text-graphite-500")}>{p.category}</p>
        <h3 className={clsx("mt-1.5 font-serif text-[21px] leading-snug", tone === "dark" ? "text-ivory" : "text-onyx")}><Link href={`/product/${p.slug}`} className="hover:text-champagne-700">{p.name}</Link></h3>
        <div className="mt-1.5 flex items-baseline justify-between gap-3">
          <Price minor={p.priceMinor} compareAt={p.compareAtMinor} className={clsx("text-[14px]", tone === "dark" ? "text-ivory/90" : "text-graphite")} />
        </div>
        <p className={clsx("mt-1 text-[11.5px]", p.availability.state === "unavailable" ? "text-danger" : tone === "dark" ? "text-ivory/50" : "text-graphite-500")}>{p.availability.label}</p>
      </div>
    </article>
  );
}

export function ProductGrid({ items, wishlist, tone }: { items: ProductCardData[]; wishlist: string[]; tone?: "light" | "dark" }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
      {items.map((p, i) => <ProductCard key={p.id} p={p} wished={wishlist.includes(p.id)} priority={i < 4} tone={tone} />)}
    </div>
  );
}

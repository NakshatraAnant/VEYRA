"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { Gallery, type GalleryMedia } from "./gallery";
import { WishlistButton } from "./wishlist-button";
import { Price } from "@/components/ui/price";
import { addToCart } from "@/app/actions/cart";
import { defaultSelection, optionStates, validateSelection, type ConfigOption, type Selection } from "@/lib/configurator";
import { track } from "@/lib/analytics";
import { CalendarIcon, ChatIcon, ReturnIcon, TruckIcon } from "@/components/site/icons";

export type PanelOption = ConfigOption & { swatch?: string | null };
export interface PanelProduct {
  id: string; name: string; sku: string; priceMinor: number; compareAtMinor: number | null; isOneOfOne: boolean; fulfilment: string;
  dispatchMin: number; dispatchMax: number; availability: { state: string; label: string }; availableQty: number; stockTracked: boolean;
  ringSizes: string[] | null; options: PanelOption[]; previewBase: { c: string; g: string; s: string; m: string } | null;
  returnable: boolean; returnWindowDays: number; category: string; isDemo: boolean;
}

const DIM_LABEL: Record<string, string> = { METAL: "Metal", METAL_COLOUR: "Metal colour", GEMSTONE: "Gemstone", DIAMOND_TYPE: "Diamond", STONE_SHAPE: "Shape", SETTING: "Setting", RING_SIZE: "Ring size", VARIATION: "Initial" };
const DIM_ORDER = ["METAL", "METAL_COLOUR", "DIAMOND_TYPE", "GEMSTONE", "STONE_SHAPE", "SETTING", "VARIATION", "RING_SIZE"];
const METAL_MAP: Record<string, string> = { "18K_YG": "yellow", "18K_WG": "white", "18K_RG": "rose", PT950: "white", YG: "yellow", WG: "white", RG: "rose" };
const SHAPE_MAP: Record<string, string> = { ROUND: "round", OVAL: "oval", CUSHION: "cushion", EMERALD: "emerald", PEAR: "pear" };
const GEM_MAP: Record<string, string> = { GARNET: "garnet", AMETHYST: "amethyst", AQUAMARINE: "aquamarine", DIAMOND_LAB: "diamond", EMERALD: "emerald", MOONSTONE: "moonstone", RUBY: "ruby", PERIDOT: "peridot", SAPPHIRE: "sapphire", TOURMALINE: "tourmaline", CITRINE: "citrine", TANZANITE: "tanzanite" };

export function ProductInteractive({ p, media, gemColour, inWishlist }: { p: PanelProduct; media: GalleryMedia[]; gemColour: string | null; inWishlist: boolean }) {
  const router = useRouter();
  const configurable = p.options.length > 0;
  const [sel, setSel] = useState<Selection>(() => (configurable ? defaultSelection(p.options) : {}));
  const [size, setSize] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const states = useMemo(() => optionStates(p.options, sel), [p.options, sel]);
  const v = useMemo(() => (configurable ? validateSelection(p.options, sel) : null), [configurable, p.options, sel]);
  const unit = p.priceMinor + (v?.priceDeltaMinor ?? 0);
  const lead = v?.leadTimeDays ?? 0;
  const dims = DIM_ORDER.filter((d) => p.options.some((o) => o.dimension === d));
  const unavailable = p.availability.state === "unavailable";
  const maxQty = p.isOneOfOne ? 1 : p.stockTracked ? Math.max(1, Math.min(p.availableQty, 10)) : 5;

  const previewUrl = useMemo(() => {
    if (!configurable || !p.previewBase) return null;
    const b = { ...p.previewBase };
    if (sel.METAL) b.m = METAL_MAP[sel.METAL] ?? b.m;
    if (sel.METAL_COLOUR) b.m = METAL_MAP[sel.METAL_COLOUR] ?? b.m;
    if (sel.STONE_SHAPE) b.s = SHAPE_MAP[sel.STONE_SHAPE] ?? b.s;
    if (sel.GEMSTONE) b.g = GEM_MAP[sel.GEMSTONE] ?? b.g;
    if (sel.SETTING === "HIDDEN_HALO" && b.c === "solitaire") b.c = "halo";
    return `/api/preview?c=${b.c}&g=${encodeURIComponent(b.g)}&s=${b.s}&m=${b.m}`;
  }, [configurable, p.previewBase, sel]);

  const choose = (dim: string, code: string) => {
    const next = { ...sel, [dim]: code };
    // drop any now-conflicting choices in other dimensions and re-fill defaults
    const st = optionStates(p.options, next);
    for (const d of Object.keys(next)) if (d !== dim && !st.find((o) => o.dimension === d && o.code === next[d])?.selectable) delete next[d];
    for (const d of dims) {
      if (next[d]) continue;
      const avail = optionStates(p.options, next).filter((o) => o.dimension === d && o.selectable);
      const pick = avail.find((o) => o.isDefault) ?? avail[0];
      if (pick) next[d] = pick.code;
    }
    setSel(next);
  };

  const submit = (buyNow: boolean) => {
    setMsg(null);
    if (!configurable && p.ringSizes && !size) { setMsg({ ok: false, text: "Please select a ring size" }); return; }
    if (v && !v.ok) { setMsg({ ok: false, text: v.errors[0] }); return; }
    start(async () => {
      const selection = configurable ? sel : p.ringSizes ? { RING_SIZE: size } : undefined;
      const r = await addToCart({ productId: p.id, quantity: qty, selection });
      if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Could not add to bag" }); return; }
      track("add_to_cart", { sku: p.sku, value: unit * qty / 100 });
      if (typeof r.count === "number") window.dispatchEvent(new CustomEvent("veyra:cart", { detail: r.count }));
      if (buyNow) { track("checkout_started", { sku: p.sku }); router.push("/checkout"); }
      else { setMsg({ ok: true, text: "Added to your bag" }); router.refresh(); }
    });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-7"><Gallery media={media} previewUrl={previewUrl} gemColour={gemColour} name={p.name} /></div>
      <div className="lg:col-span-5">
        <p className="eyebrow text-champagne-700">{p.category}</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl" data-testid="product-title">{p.name}</h1>
        <p className="mt-2 text-[12px] uppercase tracking-[0.16em] text-graphite-500">Product ID · {p.sku}</p>
        <div className="mt-6 flex items-baseline gap-3">
          <Price minor={unit} compareAt={p.compareAtMinor} className="text-2xl" />
          <span className="text-[12px] text-graphite-500">incl. GST</span>
        </div>
        {configurable && <p className="mt-1 text-[12px] text-graphite-500">Price updates with your configuration.</p>}

        {configurable && (
          <div className="mt-8 space-y-6" data-testid="configurator">
            {dims.map((d) => (
              <fieldset key={d}>
                <legend className="label">{DIM_LABEL[d]}{sel[d] ? <span className="ml-2 normal-case tracking-normal text-graphite">— {p.options.find((o) => o.dimension === d && o.code === sel[d])?.label}</span> : null}</legend>
                <div className={clsx("flex flex-wrap gap-2", d === "RING_SIZE" || d === "VARIATION" ? "grid grid-cols-6 sm:grid-cols-7" : "")}>
                  {states.filter((o) => o.dimension === d).map((o) => (
                    <button key={o.code} type="button" disabled={!o.selectable} onClick={() => choose(d, o.code)} aria-pressed={sel[d] === o.code}
                      title={!o.selectable ? "Not available with your current selection" : o.priceDeltaMinor ? `${o.priceDeltaMinor > 0 ? "+" : "−"}₹${Math.abs(o.priceDeltaMinor / 100).toLocaleString("en-IN")}` : undefined}
                      className={clsx("flex items-center gap-2 border px-3 py-2 text-[12.5px] transition", sel[d] === o.code ? "border-onyx bg-onyx text-ivory" : "border-ivory-300 hover:border-onyx", !o.selectable && "cursor-not-allowed opacity-35 line-through")}>
                      {o.swatch && <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: o.swatch }} />}
                      {d === "RING_SIZE" ? o.code : d === "VARIATION" ? o.code : o.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            {v && (
              <div className="border border-ivory-200 bg-ivory-100 p-4 text-[13px]" data-testid="config-summary">
                <p className="font-semibold">Your configuration</p>
                <ul className="mt-2 space-y-1 text-graphite">{v.summary.map((s) => <li key={s.dimension}>{DIM_LABEL[s.dimension]}: {s.label}</li>)}</ul>
                <p className="mt-3 text-graphite-500">Manufacturing estimate: {p.dispatchMin + lead}–{p.dispatchMax + lead} days from order confirmation. Only combinations our atelier can make are offered.</p>
              </div>
            )}
          </div>
        )}

        {!configurable && p.ringSizes && (
          <fieldset className="mt-8">
            <legend className="label">Ring size <Link href="/faq#sizing" className="ml-2 normal-case tracking-normal text-champagne-700 underline">Size guide</Link></legend>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
              {p.ringSizes.map((s) => <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={size === s} className={clsx("border py-2 text-[13px]", size === s ? "border-onyx bg-onyx text-ivory" : "border-ivory-300 hover:border-onyx")}>{s}</button>)}
            </div>
          </fieldset>
        )}

        <p className={clsx("mt-8 flex items-center gap-2 text-[13px]", unavailable ? "text-danger" : "text-success")} data-testid="availability"><span className={clsx("h-2 w-2 rounded-full", unavailable ? "bg-danger" : "bg-success")} />{p.availability.label}</p>

        <div className="mt-5 flex gap-3">
          {!p.isOneOfOne && (
            <label className="flex h-12 items-center border border-ivory-300">
              <span className="sr-only">Quantity</span>
              <button type="button" className="h-full w-10" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
              <span className="w-8 text-center text-[14px]" aria-live="polite">{qty}</span>
              <button type="button" className="h-full w-10" onClick={() => setQty(Math.min(maxQty, qty + 1))} aria-label="Increase quantity">+</button>
            </label>
          )}
          <button className="btn-primary flex-1" disabled={pending || unavailable} onClick={() => submit(false)} data-testid="add-to-bag">{pending ? "Adding…" : "Add to Bag"}</button>
          <WishlistButton productId={p.id} initial={inWishlist} className="grid h-12 w-12 shrink-0 place-items-center border border-ivory-300 hover:border-onyx" />
        </div>
        <button className="btn-outline mt-3 w-full" disabled={pending || unavailable} onClick={() => submit(true)} data-testid="buy-now">Buy Now</button>
        {msg && <p role="status" className={clsx("mt-3 text-[13px]", msg.ok ? "text-success" : "text-danger")}>{msg.text}{msg.ok && <> · <Link href="/cart" className="underline">View bag</Link></>}</p>}

        <ul className="mt-8 divide-y divide-ivory-200 border-y border-ivory-200 text-[13px]">
          <li className="flex items-start gap-3 py-3.5"><TruckIcon /><span><strong className="font-semibold">Insured delivery across India.</strong> {p.fulfilment === "MADE_TO_ORDER" ? `Crafted to order: dispatch in ${p.dispatchMin + lead}–${p.dispatchMax + lead} days.` : `Dispatch in ${p.dispatchMin}–${p.dispatchMax} working days.`} <Link href="/policies/shipping" className="underline">Shipping</Link></span></li>
          <li className="flex items-start gap-3 py-3.5"><ReturnIcon /><span>{p.returnable ? `Returnable within ${p.returnWindowDays} days of delivery, subject to inspection.` : "Made to order / personalised — not returnable unless faulty."} <Link href="/policies/returns-refunds" className="underline">Returns</Link></span></li>
          <li className="flex items-start gap-3 py-3.5"><ChatIcon /><span>Questions about this piece? <Link href={`/concierge?type=PRODUCT&product=${p.id}`} className="underline">Request assistance</Link></span></li>
          <li className="flex items-start gap-3 py-3.5"><CalendarIcon /><span><Link href={`/concierge/appointment?purpose=${encodeURIComponent(`Product consultation: ${p.sku}`)}`} className="underline">Book a consultation</Link> — virtual or in person.</span></li>
        </ul>
      </div>

      {/* Mobile sticky purchase bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-ivory-200 bg-ivory-50/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1"><p className="truncate text-[12px] text-graphite-500">{p.name}</p><Price minor={unit} className="text-[15px] font-medium" /></div>
        <button className="btn-primary h-11 px-5" disabled={pending || unavailable} onClick={() => submit(false)}>{pending ? "…" : "Add to Bag"}</button>
      </div>
    </div>
  );
}

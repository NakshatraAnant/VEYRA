import type { Metadata } from "next";
import Link from "next/link";
import { getCartView } from "@/lib/cart";
import { computeTotals } from "@/lib/pricing";
import { getSetting } from "@/lib/settings";
import { CartLines } from "@/components/product/cart-lines";
import { Price } from "@/components/ui/price";
import { EmptyState } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Shopping Bag", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const [cart, pricing] = await Promise.all([getCartView(), getSetting("pricing")]);
  const totals = computeTotals(cart.lines.map((l) => ({ unitMinor: l.unitMinor, quantity: l.quantity })), "STANDARD_INSURED", pricing);
  return (
    <section className="container-luxe py-14 md:py-20">
      <h1 className="display text-5xl md:text-6xl">Your bag</h1>
      {cart.lines.length === 0 && cart.saved.length === 0 ? (
        <div className="mt-10"><EmptyState title="Your bag is empty" body="Discover pieces chosen with intent, or let VEYRA Concierge guide you." action={{ label: "Explore jewellery", href: "/jewellery" }} /></div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {cart.issues.length > 0 && <div role="alert" className="mb-6 border border-danger/30 bg-danger/5 p-4 text-[13px] text-danger">{cart.issues.map((i) => <p key={i}>{i}</p>)}<p className="mt-1 text-graphite">Please update these items before checkout.</p></div>}
            {cart.lines.length === 0 && <p className="mb-6 text-[14px] text-graphite-500">No items in your bag — your saved items are below.</p>}
            <CartLines lines={cart.lines} saved={cart.saved} />
          </div>
          <aside className="lg:col-span-4">
            <div className="sticky top-32 border border-ivory-200 bg-white p-6">
              <h2 className="font-serif text-2xl">Summary</h2>
              <dl className="mt-5 space-y-3 text-[14px]">
                <div className="flex justify-between"><dt>Subtotal</dt><dd><Price minor={totals.subtotal} forceINR /></dd></div>
                <div className="flex justify-between"><dt>Insured shipping</dt><dd>{totals.shipping === 0 ? "Complimentary" : <Price minor={totals.shipping} forceINR />}</dd></div>
                <div className="flex justify-between text-graphite-500"><dt>{pricing.taxLabel}</dt><dd><Price minor={totals.tax} forceINR /></dd></div>
                <div className="flex justify-between border-t border-ivory-200 pt-3 text-[16px] font-semibold"><dt>Total</dt><dd data-testid="cart-total"><Price minor={totals.total} forceINR /></dd></div>
              </dl>
              {cart.tradeDiscount > 0 && <p className="mt-3 text-[12px] text-success">Trade pricing ({cart.tradeDiscount}% ) applied to eligible items.</p>}
              <Link href="/checkout" aria-disabled={cart.lines.length === 0 || cart.issues.length > 0} className={`btn-primary mt-6 w-full ${cart.lines.length === 0 || cart.issues.length > 0 ? "pointer-events-none opacity-40" : ""}`} data-testid="checkout-link">Proceed to checkout</Link>
              <p className="mt-4 text-[12px] leading-relaxed text-graphite-500">All prices in INR. Delivery options and final totals are confirmed at checkout. Items in your bag are not reserved until you place your order.</p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

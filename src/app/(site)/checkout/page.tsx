import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCartView } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { activeProvider } from "@/lib/payments";
import { CheckoutForm } from "@/components/forms/checkout-form";
import { Breadcrumbs } from "@/components/ui/primitives";
import { Track } from "@/components/site/track";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const cart = await getCartView();
  if (!cart.lines.length) redirect("/cart");
  const [user, pricing, countries] = await Promise.all([getCurrentUser(), getSetting("pricing"), prisma.country.findMany({ orderBy: [{ checkoutEnabled: "desc" }, { name: "asc" }] })]);
  const addresses = user ? await prisma.address.findMany({ where: { userId: user.id }, orderBy: { isDefault: "desc" } }) : [];
  const provider = activeProvider();
  return (
    <section className="container-luxe py-12 md:py-16">
      <Track event="checkout_started" />
      <Breadcrumbs items={[{ label: "Bag", href: "/cart" }, { label: "Checkout" }]} />
      <h1 className="display mt-6 text-5xl">Checkout</h1>
      {cart.issues.length > 0 && <div role="alert" className="mt-6 border border-danger/30 bg-danger/5 p-4 text-[13px] text-danger">{cart.issues.join("; ")} — please return to your bag to resolve.</div>}
      <div className="mt-10">
        <CheckoutForm
          lines={cart.lines.map((l) => ({ unitMinor: l.unitMinor, quantity: l.quantity, name: l.name, summary: l.summary.map((s) => s.label).join(" · "), lineMinor: l.lineMinor, image: l.image }))}
          pricing={pricing}
          countries={countries.map((c) => ({ code: c.code, name: c.name, checkoutEnabled: c.checkoutEnabled && c.shippingEnabled, dutiesNote: c.dutiesNote, taxRatePercent: Number(c.taxRatePercent) }))}
          user={user ? { email: user.email, name: user.name, phone: user.phone } : null}
          addresses={addresses}
          providerLabel={provider?.label ?? null}
          isDemo={provider?.id === "demo"}
        />
      </div>
    </section>
  );
}

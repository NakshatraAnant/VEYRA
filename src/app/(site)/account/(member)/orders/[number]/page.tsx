import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL, human } from "@/lib/status";
import { orderToken } from "@/lib/order-access";
import { OrderTimeline } from "@/components/order/timeline";
import { StatusPill } from "@/components/ui/primitives";
import { ReturnForm } from "@/components/forms/account-forms";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

export default async function AccountOrder({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await requireUser(`/account/orders/${number}`);
  const order = await prisma.order.findFirst({ where: { number, userId: user.id }, include: { items: { include: { product: { select: { slug: true, sku: true } } } }, history: { orderBy: { createdAt: "asc" } }, shipments: true, returns: { orderBy: { createdAt: "desc" } }, refunds: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } } });
  if (!order) notFound();
  const ship = order.shippingAddress as Record<string, string>;
  const openReturn = order.returns.find((r) => !["REJECTED", "COMPLETED"].includes(r.status));
  return (
    <div className="space-y-10">
      <div>
        <Link href="/account/orders" className="text-[13px] text-graphite-500 hover:text-onyx">← All orders</Link>
        <h2 className="mt-3 font-serif text-4xl">Order {order.number}</h2>
        <div className="mt-3 flex flex-wrap gap-2"><StatusPill>{ORDER_STATUS_LABEL[order.status]}</StatusPill>{order.isDemo && <StatusPill tone="gold">Demonstration order — no payment taken</StatusPill>}</div>
        {order.status === "PENDING_PAYMENT" && <Link href={`/checkout/pay/${order.number}?t=${orderToken(order.number)}`} className="btn-primary mt-5">Complete payment</Link>}
      </div>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <h3 className="eyebrow text-graphite-500">Items</h3>
          <ul className="mt-3 divide-y divide-ivory-200 border-y border-ivory-200 text-[14px]">
            {order.items.map((i) => { const s = (i.configuration as { summary?: { label: string }[] } | null)?.summary; return (
              <li key={i.id} className="flex justify-between gap-4 py-3"><span><Link href={`/product/${i.product.slug}`} className="hover:underline">{i.name}</Link> × {i.quantity}{s?.length ? <span className="block text-[12px] text-graphite-500">{s.map((x) => x.label).join(" · ")}</span> : null}<span className="block text-[12px] text-graphite-500"><Link href={`/passport/${i.sku}`} className="underline">VEYRA Passport</Link></span></span><span>{formatMoney(i.lineTotal)}</span></li>
            ); })}
          </ul>
          <dl className="mt-4 space-y-1.5 text-[14px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
            {Number(order.discountTotal) > 0 && <div className="flex justify-between"><dt>Trade discount</dt><dd>−{formatMoney(order.discountTotal)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{Number(order.shippingTotal) ? formatMoney(order.shippingTotal) : "Complimentary"}</dd></div>
            <div className="flex justify-between text-graphite-500"><dt>GST (included)</dt><dd>{formatMoney(order.taxTotal, "INR", { decimals: true })}</dd></div>
            <div className="flex justify-between border-t border-ivory-200 pt-2 font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
          </dl>
          <p className="mt-6 text-[13px] text-graphite-500">Shipping to {ship.fullName}, {ship.line1}, {ship.city}, {ship.state} {ship.postalCode}</p>
          {order.payments[0] && <p className="mt-2 text-[13px] text-graphite-500">Payment: {human(order.payments[0].status)} via {order.payments[0].provider === "demo" ? "demonstration mode" : order.payments[0].provider}</p>}
          <p className="mt-6 text-[13px]"><Link href="/policies/shipping" className="underline">Shipping policy</Link> · <Link href="/policies/returns-refunds" className="underline">Returns policy</Link> · <Link href={`/concierge?subject=${order.number}`} className="underline">Contact Concierge</Link></p>
        </div>
        <div>
          <h3 className="eyebrow text-graphite-500">Progress</h3>
          <div className="mt-5"><OrderTimeline history={order.history} /></div>
          {order.shipments.map((s) => <p key={s.id} className="mt-5 text-[13px]">Shipped via {s.carrier}{s.trackingNumber ? ` · ${s.trackingNumber}` : ""}{s.trackingUrl ? <> · <a href={s.trackingUrl} target="_blank" rel="noopener noreferrer" className="underline">Track parcel</a></> : null}</p>)}
        </div>
      </div>
      {order.returns.length > 0 && (
        <section><h3 className="font-serif text-2xl">Returns</h3>
          <ul className="mt-3 space-y-2 text-[14px]">{order.returns.map((r) => <li key={r.id}>{r.createdAt.toLocaleDateString("en-IN")} — {r.reason} · <StatusPill>{human(r.status)}</StatusPill></li>)}</ul>
          {order.refunds.map((f) => <p key={f.id} className="mt-2 text-[13px] text-graphite-500">Refund {formatMoney(f.amount)} · {human(f.status)}</p>)}
        </section>
      )}
      {order.status === "DELIVERED" && !openReturn && <section className="card p-6"><h3 className="font-serif text-2xl">Request a return</h3><p className="mb-5 mt-2 text-[13px] text-graphite-500">Eligibility depends on the item and the return window shown on its product page. Bespoke and personalised pieces are not returnable except where faulty.</p><ReturnForm orderNumber={order.number} /></section>}
    </div>
  );
}

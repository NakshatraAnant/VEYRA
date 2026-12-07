import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { verifyOrderToken } from "@/lib/order-access";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/status";
import { OrderTimeline } from "@/components/order/timeline";
import { StatusPill } from "@/components/ui/primitives";
import { Track } from "@/components/site/track";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  const { number } = await params;
  const { t } = await searchParams;
  const order = await prisma.order.findUnique({ where: { number }, include: { items: true, history: { orderBy: { createdAt: "asc" } }, shipments: true } });
  if (!order) notFound();
  const user = await getCurrentUser();
  if (!(verifyOrderToken(number, t) || (user && order.userId === user.id))) notFound();
  const paid = order.status !== "PENDING_PAYMENT" && order.status !== "CANCELLED";
  const ship = order.shippingAddress as Record<string, string>;
  return (
    <section className="container-luxe max-w-4xl py-16">
      {paid && <Track event="purchase_confirmed" props={{ order: order.number, demo: order.isDemo }} />}
      <p className="eyebrow text-champagne-700">Order {order.number}</p>
      <h1 className="display mt-3 text-5xl" data-testid="order-heading">{paid ? "Thank you." : order.status === "CANCELLED" ? "Order cancelled" : "Awaiting payment"}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-3"><StatusPill tone={paid ? "good" : "warn"}>{ORDER_STATUS_LABEL[order.status]}</StatusPill>{order.isDemo && <StatusPill tone="gold">Demonstration order — no payment taken</StatusPill>}</div>
      <p className="mt-5 max-w-xl text-[15px] text-graphite">{paid ? `We have received your order. A confirmation has been sent to ${order.email}. We will keep you updated at each stage.` : order.status === "PENDING_PAYMENT" ? "Your order has been created but payment has not been confirmed." : "This order was cancelled."}</p>
      {order.status === "PENDING_PAYMENT" && <Link href={`/checkout/pay/${order.number}?t=${t ?? ""}`} className="btn-primary mt-6">Complete payment</Link>}
      <div className="mt-12 grid gap-12 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl">Items</h2>
          <ul className="mt-4 divide-y divide-ivory-200 border-y border-ivory-200 text-[14px]">
            {order.items.map((i) => { const s = (i.configuration as { summary?: { label: string }[] } | null)?.summary; return <li key={i.id} className="flex justify-between gap-4 py-3"><span>{i.name} × {i.quantity}{s?.length ? <span className="block text-[12px] text-graphite-500">{s.map((x) => x.label).join(" · ")}</span> : null}</span><span>{formatMoney(i.lineTotal)}</span></li>; })}
          </ul>
          <dl className="mt-4 space-y-1.5 text-[14px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{Number(order.shippingTotal) ? formatMoney(order.shippingTotal) : "Complimentary"}</dd></div>
            <div className="flex justify-between text-graphite-500"><dt>GST (included)</dt><dd>{formatMoney(order.taxTotal, "INR", { decimals: true })}</dd></div>
            <div className="flex justify-between border-t border-ivory-200 pt-2 font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
          </dl>
          <p className="mt-6 text-[13px] text-graphite-500">Delivering to {ship.fullName}, {ship.city}, {ship.state} {ship.postalCode}</p>
        </div>
        <div>
          <h2 className="font-serif text-2xl">Progress</h2>
          <div className="mt-6"><OrderTimeline history={order.history} /></div>
          {order.shipments.map((s) => <p key={s.id} className="mt-6 text-[13px]">Shipped via {s.carrier}{s.trackingNumber ? ` · ${s.trackingNumber}` : ""}{s.trackingUrl ? <> · <a href={s.trackingUrl} className="underline" rel="noopener noreferrer" target="_blank">Track</a></> : null}</p>)}
        </div>
      </div>
      <div className="mt-14 flex flex-wrap gap-3">{user ? <Link href="/account/orders" className="btn-outline">View my orders</Link> : <Link href={`/account/register?next=/account/orders`} className="btn-outline">Create an account</Link>}<Link href="/" className="btn-primary">Continue exploring</Link></div>
    </section>
  );
}

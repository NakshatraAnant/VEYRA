import Link from "@/components/admin/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatMoney, toMinor } from "@/lib/money";
import { ORDER_STATUS_LABEL, ORDER_TRANSITIONS, human } from "@/lib/status";
import { addShipment, changeOrderStatus, completeRefund, createRefund } from "@/app/actions/admin/orders";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, F } from "@/components/admin/action-form";
import { OrderTimeline } from "@/components/order/timeline";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Order" };

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff("orders.view");
  const { id } = await params;
  const o = await prisma.order.findUnique({ where: { id }, include: { items: { include: { product: { select: { id: true, slug: true } } } }, history: { orderBy: { createdAt: "asc" } }, payments: { orderBy: { createdAt: "desc" } }, shipments: true, returns: true, refunds: { orderBy: { createdAt: "desc" } }, user: { select: { id: true, name: true } } } });
  if (!o) notFound();
  const next = ORDER_TRANSITIONS[o.status].filter((s) => s !== "PAYMENT_CONFIRMED");
  const ship = o.shippingAddress as Record<string, string>;
  const edit = can(user.role, "orders.edit"); const refunds = can(user.role, "refunds.manage");
  const refunded = o.refunds.filter((r) => r.status !== "FAILED").reduce((s, r) => s + toMinor(r.amount), 0);
  return (
    <div className="max-w-6xl space-y-6">
      <Link href="/admin/orders" className="text-[12px] underline">← Orders</Link>
      <AdminHeader title={`Order ${o.number}`} sub={<>{fmtDate(o.createdAt, true)} · <StatusPill>{ORDER_STATUS_LABEL[o.status]}</StatusPill>{o.isDemo && <> · <StatusPill tone="gold">Demonstration — no payment taken</StatusPill></>}</>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Items" className="lg:col-span-2">
          <table className="admin-table"><thead><tr><th>Item</th><th>Fulfilment</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead><tbody>
            {o.items.map((i) => { const s = (i.configuration as { summary?: { label: string }[] } | null)?.summary; return <tr key={i.id}><td><Link className="underline" href={`/admin/products/${i.product.id}`}>{i.name}</Link><div className="text-[11px] text-graphite-500">{i.sku}{s?.length ? ` · ${s.map((x) => x.label).join(" · ")}` : ""}</div></td><td>{human(i.fulfilment)}</td><td className="text-right">{i.quantity}</td><td className="text-right">{formatMoney(i.lineTotal)}</td></tr>; })}
          </tbody></table>
          <dl className="ml-auto mt-4 max-w-xs space-y-1 text-[13px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(o.subtotal)}</dd></div>
            {Number(o.discountTotal) > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatMoney(o.discountTotal)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping ({human(o.deliveryPreference)})</dt><dd>{formatMoney(o.shippingTotal)}</dd></div>
            <div className="flex justify-between text-graphite-500"><dt>GST included</dt><dd>{formatMoney(o.taxTotal, "INR", { decimals: true })}</dd></div>
            <div className="flex justify-between border-t pt-1 font-semibold"><dt>Total</dt><dd>{formatMoney(o.total)}</dd></div>
          </dl>
        </Section>
        <Section title="Customer">
          <p className="text-[13px]">{o.customerName}<br />{o.email}<br />{o.phone}</p>
          <p className="mt-3 text-[13px] text-graphite">{ship.fullName}<br />{ship.line1}{ship.line2 ? `, ${ship.line2}` : ""}<br />{ship.city}, {ship.state} {ship.postalCode}<br />{ship.country}</p>
          {o.notes && <p className="mt-3 text-[13px]"><strong>Notes:</strong> {o.notes}</p>}
          <p className="mt-3 text-[12px] text-graphite-500">{o.user ? `Account: ${o.user.name}` : "Guest checkout"}</p>
        </Section>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Update status" className="lg:col-span-2">
          {edit && next.length ? <ActionForm action={changeOrderStatus.bind(null, o.id)} submit="Update status" className="grid gap-3 md:grid-cols-2 md:space-y-0" testId="order-status-form">
            <F label="Move to" name="to" as="select" options={next.map((s) => [s, ORDER_STATUS_LABEL[s]] as [string, string])} />
            <F label="Note (internal, shown in timeline)" name="note" />
            {!o.shipments.length && next.includes("SHIPPED") && <><F label="Carrier (required to ship)" name="carrier" /><F label="Tracking number" name="trackingNumber" /><F label="Tracking URL" name="trackingUrl" className="md:col-span-2" />{o.country !== "IN" && <F label="Export documentation ref" name="exportDocsRef" className="md:col-span-2" />}</>}
          </ActionForm> : <p className="text-[13px] text-graphite-500">{o.status === "PENDING_PAYMENT" ? "Awaiting verified payment. Payment confirmation cannot be set manually; unpaid orders auto-cancel when the reservation expires." : "No further manual transitions available."}</p>}
          {o.status === "PENDING_PAYMENT" && edit && <p className="mt-3 text-[12px] text-graphite-500">You may cancel this order above, which releases reserved stock.</p>}
          <div className="mt-6"><OrderTimeline history={o.history} /></div>
        </Section>
        <div className="space-y-6">
          <Section title="Payments">
            <ul className="space-y-2 text-[13px]">{o.payments.map((p) => <li key={p.id}>{p.provider}{p.isDemo && " (demo)"} · {human(p.status)} · {formatMoney(p.amount)}<div className="text-[11px] text-graphite-500">{p.providerPaymentId ?? "—"} · {fmtDate(p.createdAt, true)}{p.failureReason ? ` · ${p.failureReason}` : ""}</div></li>)}</ul>
          </Section>
          <Section title="Shipments">
            <ul className="space-y-2 text-[13px]">{o.shipments.map((s) => <li key={s.id}>{s.carrier} · {s.trackingNumber ?? "no tracking"} · {human(s.status)}{s.exportDocsRef && <> · export docs {s.exportDocsRef}</>}{s.trackingUrl && <> · <a href={s.trackingUrl} className="underline" target="_blank" rel="noopener noreferrer">Track</a></>}</li>)}{!o.shipments.length && <li className="text-graphite-500">None yet.</li>}</ul>
            {edit && <ActionForm action={addShipment.bind(null, o.id)} submit="Add shipment" className="mt-4"><F label="Carrier" name="carrier" required /><F label="Tracking number" name="trackingNumber" /><F label="Tracking URL" name="trackingUrl" />{o.country !== "IN" && <F label="Export documentation ref (shipping bill / commercial invoice)" name="exportDocsRef" required />}</ActionForm>}
          </Section>
          {refunds && <Section title="Refunds">
            <ul className="space-y-2 text-[13px]">{o.refunds.map((r) => <li key={r.id}>{formatMoney(r.amount)} · {human(r.status)}<div className="text-[11px] text-graphite-500">{r.note}{r.providerRefundId ? ` · ${r.providerRefundId}` : ""}</div>
              {r.status === "PENDING" && <ActionForm action={completeRefund.bind(null, r.id)} submit="Mark completed" className="mt-2"><F label="Provider refund reference" name="providerRefundId" required /></ActionForm>}</li>)}</ul>
            {["CANCELLED", "RETURNED", "REFUND_PROCESSING"].includes(o.status) && refunded < toMinor(o.total) && <ActionForm action={createRefund.bind(null, o.id)} submit="Raise refund" className="mt-4" confirm="Raise this refund?"><F label={`Amount (max ${formatMoney((toMinor(o.total) - refunded) / 100)})`} name="amount" type="number" step="0.01" required /><F label="Note" name="note" /></ActionForm>}
            {o.returns.length > 0 && <Link href="/admin/returns" className="mt-3 block text-[12px] underline">View return requests</Link>}
          </Section>}
        </div>
      </div>
    </div>
  );
}

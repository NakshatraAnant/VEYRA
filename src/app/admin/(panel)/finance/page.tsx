import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatMoney, toMinor } from "@/lib/money";
import { AdminHeader, Section, Stat } from "@/components/admin/ui";

export const metadata = { title: "Finance" };

export default async function FinanceAdmin({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const user = await requireStaff("finance.view");
  const days = Math.min(365, Math.max(1, Number((await searchParams).days) || 30));
  const since = new Date(Date.now() - days * 864e5);
  const [livePayments, demoCount, refunds, items] = await Promise.all([
    prisma.payment.findMany({ where: { isDemo: false, status: { in: ["CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"] }, createdAt: { gte: since } }, include: { order: { select: { taxTotal: true, shippingTotal: true } } } }),
    prisma.order.count({ where: { isDemo: true, createdAt: { gte: since } } }),
    prisma.refund.findMany({ where: { status: "COMPLETED", createdAt: { gte: since }, order: { isDemo: false } } }),
    prisma.orderItem.findMany({ where: { order: { isDemo: false, status: { notIn: ["PENDING_PAYMENT", "CANCELLED"] }, createdAt: { gte: since } } }, include: { order: { select: { shippingTotal: true } }, product: { select: { costPrice: true, manufacturingCost: true, name: true, sku: true, inventory: { select: { ownership: true } }, supplierLinks: { select: { costPrice: true, supplier: { select: { id: true, name: true } } } } } } } }),
  ]);
  const [pendingOrders, acceptedQuotes] = await Promise.all([
    prisma.order.findMany({ where: { isDemo: false, status: "PENDING_PAYMENT" }, select: { total: true, reservationExpiresAt: true } }),
    prisma.quotation.findMany({ where: { status: "ACCEPTED" }, select: { amount: true, entityType: true } }),
  ]);
  const gross = livePayments.reduce((s, p) => s + toMinor(p.amount), 0);
  const tax = livePayments.reduce((s, p) => s + toMinor(p.order.taxTotal), 0);
  const refunded = refunds.reduce((s, r) => s + toMinor(r.amount), 0);
  const costs = can(user.role, "costs.view");
  const missing = items.filter((i) => i.product.costPrice == null && i.product.manufacturingCost == null);
  const revenueEx = items.reduce((s, i) => s + toMinor(i.lineTotal), 0);
  const cogs = items.reduce((s, i) => s + (toMinor(i.product.costPrice ?? 0) + toMinor(i.product.manufacturingCost ?? 0)) * i.quantity, 0);
  // Supplier payables (estimate): stock held by a supplier or on consignment is owed to the supplier once sold.
  const payables = new Map<string, { name: string; minor: number; missing: number }>();
  for (const i of items) {
    const own = i.product.inventory?.ownership;
    if (own !== "SUPPLIER_HELD" && own !== "CONSIGNMENT") continue;
    const link = i.product.supplierLinks[0];
    const key = link?.supplier.id ?? "unassigned";
    const cur = payables.get(key) ?? { name: link?.supplier.name ?? "No supplier assigned", minor: 0, missing: 0 };
    const unit = link?.costPrice ?? i.product.costPrice;
    if (unit == null) cur.missing += 1; else cur.minor += toMinor(unit) * i.quantity;
    payables.set(key, cur);
  }
  const now = new Date();
  const receivableOrders = pendingOrders.filter((o) => !o.reservationExpiresAt || o.reservationExpiresAt > now);
  const receivableMinor = receivableOrders.reduce((s, o) => s + toMinor(o.total), 0);
  const quotedMinor = acceptedQuotes.reduce((s, q) => s + toMinor(q.amount), 0);
  const shippingCollected = [...new Map(items.map((i) => [i.orderId, toMinor(i.order.shippingTotal)])).values()].reduce((s, v) => s + v, 0);
  const byProduct = new Map<string, { name: string; sku: string; revenue: number; cost: number; complete: boolean }>();
  for (const i of items) {
    const cur = byProduct.get(i.productId) ?? { name: i.product.name, sku: i.product.sku, revenue: 0, cost: 0, complete: true };
    cur.revenue += toMinor(i.lineTotal);
    if (i.product.costPrice == null && i.product.manufacturingCost == null) cur.complete = false;
    cur.cost += (toMinor(i.product.costPrice ?? 0) + toMinor(i.product.manufacturingCost ?? 0)) * i.quantity;
    byProduct.set(i.productId, cur);
  }
  return (
    <div className="space-y-6">
      <AdminHeader title="Finance" sub={`Last ${days} days · live (non-demo) data only · ${demoCount} demonstration order(s) excluded`} actions={<form className="flex gap-2"><select name="days" defaultValue={String(days)} className="input h-9 w-32 text-[13px]"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="365">365 days</option></select><button className="btn-outline btn-sm">Apply</button></form>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Gross captured" value={formatMoney(gross / 100)} note="Verified provider payments" />
        <Stat label="GST collected (incl.)" value={formatMoney(tax / 100)} />
        <Stat label="Refunds completed" value={formatMoney(refunded / 100)} />
        <Stat label="Net of refunds" value={formatMoney((gross - refunded) / 100)} />
      </div>
      {costs && <Section title="Margin estimate">
        {items.length === 0 ? <p className="text-[13px] text-graphite-500">No live sales in this period, so no margin can be calculated.</p> : <>
          <p className="text-[13px]">Line revenue {formatMoney(revenueEx / 100)} · recorded costs {formatMoney(cogs / 100)} · indicative gross margin {revenueEx ? Math.round(((revenueEx - cogs) / revenueEx) * 100) : 0}%</p>
          {missing.length > 0 && <p className="mt-2 text-[13px] text-danger">Incomplete: {missing.length} sold line(s) have no cost recorded, so this margin is overstated. Add costs on: {[...new Set(missing.map((m) => m.product.sku))].join(", ")}</p>}
        </>}
        <p className="mt-3 text-[11px] text-graphite-500">Indicative only. Excludes payment fees, shipping, insurance, overheads; not an accounting statement.</p>
      </Section>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Receivable — awaiting payment" value={formatMoney(receivableMinor / 100)} note={`${receivableOrders.length} live order(s) with an active reservation`} />
        <Stat label="Accepted quotations" value={formatMoney(quotedMinor / 100)} note={`${acceptedQuotes.length} accepted, not yet invoiced through checkout`} />
        <Stat label="Shipping charged to clients" value={formatMoney(shippingCollected / 100)} note="Carrier costs are not recorded yet" />
        <Stat label="Payment charges" value="Not recorded" note="Read fees from Razorpay settlement reports" />
      </div>
      {costs && <Section title="Supplier payables (estimate)">
        {payables.size === 0 ? <p className="text-[13px] text-graphite-500">No supplier-held or consignment pieces sold in this period.</p> : (
          <table className="admin-table"><thead><tr><th>Supplier</th><th>Owed on sold pieces</th><th>Lines without cost</th></tr></thead><tbody>
            {[...payables.values()].map((v) => <tr key={v.name}><td>{v.name}</td><td>{formatMoney(v.minor / 100)}</td><td className={v.missing ? "text-danger" : ""}>{v.missing || "—"}</td></tr>)}
          </tbody></table>
        )}
        <p className="mt-3 text-[11px] text-graphite-500">Derived from sold supplier-held and consignment stock at the recorded supplier cost. There is no supplier settlement ledger yet, so payments already made to suppliers are not deducted.</p>
      </Section>}
      {costs && byProduct.size > 0 && <Section title="Product-level margins">
        <table className="admin-table"><thead><tr><th>Product</th><th>Revenue</th><th>Recorded cost</th><th>Margin</th></tr></thead><tbody>
          {[...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 25).map((r) => <tr key={r.sku}><td>{r.name}<div className="text-[11px] text-graphite-500">{r.sku}</div></td><td>{formatMoney(r.revenue / 100)}</td><td>{r.complete ? formatMoney(r.cost / 100) : <span className="text-danger">Cost missing</span>}</td><td>{r.complete && r.revenue ? `${Math.round(((r.revenue - r.cost) / r.revenue) * 100)}%` : "—"}</td></tr>)}
        </tbody></table>
      </Section>}
      <Section title="Accounting notes"><ul className="list-disc space-y-1 pl-5 text-[13px] text-graphite"><li>GST invoices and e-invoicing are not generated by this system yet — integrate an invoicing/accounting tool before launch.</li><li>Payment reconciliation should be performed against the Razorpay settlement reports.</li></ul></Section>
    </div>
  );
}

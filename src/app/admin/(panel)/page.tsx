import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatMoney, toMinor } from "@/lib/money";
import { releaseExpiredReservations } from "@/lib/orders";
import { integrationStatus } from "@/lib/env";
import { ORDER_STATUS_LABEL } from "@/lib/status";
import { AdminHeader, Section, Stat, fmtDate } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/primitives";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireStaff("dashboard.view");
  const { denied } = await searchParams;
  await releaseExpiredReservations();
  const since = new Date(Date.now() - 30 * 864e5);
  const [liveOrders, demoOrders, captured, pendingPay, toFulfil, bespoke, sourcing, concierge, appts, trade, inventory, recent, catSales] = await Promise.all([
    prisma.order.count({ where: { isDemo: false } }),
    prisma.order.count({ where: { isDemo: true } }),
    prisma.payment.findMany({ where: { status: { in: ["CAPTURED", "PARTIALLY_REFUNDED"] }, isDemo: false, createdAt: { gte: since } }, select: { amount: true } }),
    prisma.order.count({ where: { status: "PENDING_PAYMENT" } }),
    prisma.order.count({ where: { status: { in: ["PAYMENT_CONFIRMED", "PROCESSING", "AWAITING_PROCUREMENT", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH"] } } }),
    prisma.bespokeProject.count({ where: { status: { in: ["NEW", "UNDER_REVIEW"] } } }),
    prisma.sourcingRequest.count({ where: { status: { in: ["NEW", "UNDER_REVIEW"] } } }),
    prisma.conciergeEnquiry.count({ where: { status: "NEW" } }),
    prisma.appointment.count({ where: { status: "REQUESTED" } }),
    prisma.tradeApplication.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    prisma.inventory.findMany({ where: { product: { status: { not: "ARCHIVED" }, fulfilment: { in: ["READY_STOCK", "ONE_OF_ONE"] } } }, include: { product: { select: { id: true, name: true, sku: true, isDemo: true } } } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.$queryRaw<{ name: string; units: bigint; demo: boolean }[]>`
      SELECT c.name, SUM(oi.quantity)::bigint AS units, o."isDemo" AS demo
      FROM "OrderItem" oi JOIN "Order" o ON o.id = oi."orderId" JOIN "Product" p ON p.id = oi."productId" JOIN "Category" c ON c.id = p."categoryId"
      WHERE o.status NOT IN ('PENDING_PAYMENT','CANCELLED') GROUP BY c.name, o."isDemo" ORDER BY units DESC LIMIT 12`,
  ]);
  const revenue = captured.reduce((s, p) => s + toMinor(p.amount), 0);
  const low = inventory.filter((i) => i.onHand - i.reserved <= i.lowStockThreshold);
  const aged = inventory.filter((i) => i.receivedAt && i.onHand > 0 && Date.now() - i.receivedAt.getTime() > 180 * 864e5);
  const enquiries = bespoke + sourcing + concierge + appts;
  const integrations = integrationStatus();
  return (
    <div className="space-y-8">
      <AdminHeader title={`Good day, ${user.name.split(" ")[0]}`} sub="Operational overview" />
      {denied && <p className="border border-danger/30 bg-danger/5 px-4 py-3 text-[13px] text-danger" role="alert">Access denied: your role does not include “{denied}”.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {can(user.role, "finance.view") && <Stat label="Live revenue (30 days)" value={formatMoney(revenue)} note="Verified, non-demo captured payments only" />}
        <Stat label="Live orders" value={liveOrders} note={`${demoOrders} demonstration order(s) excluded`} href={can(user.role, "orders.view") ? "/admin/orders" : undefined} />
        <Stat label="To fulfil" value={toFulfil} note={`${pendingPay} awaiting payment`} href={can(user.role, "orders.view") ? "/admin/orders?status=open" : undefined} />
        <Stat label="Open enquiries" value={enquiries} note={`Bespoke ${bespoke} · Sourcing ${sourcing} · Concierge ${concierge} · Appts ${appts}`} href={can(user.role, "enquiries.view") ? "/admin/enquiries" : undefined} />
        {can(user.role, "trade.view") && <Stat label="Trade applications" value={trade} href="/admin/trade" />}
        {can(user.role, "inventory.view") && <Stat label="Low stock" value={low.length} tone={low.length ? "warn" : undefined} href="/admin/inventory?filter=low" />}
        {can(user.role, "inventory.view") && <Stat label="Aged stock (>180 days)" value={aged.length} />}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {can(user.role, "orders.view") && (
          <Section title="Recent orders" actions={<Link href="/admin/orders" className="text-[12px] underline">All orders</Link>}>
            {recent.length ? <table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="text-right">Total</th></tr></thead><tbody>
              {recent.map((o) => <tr key={o.id}><td><Link className="underline" href={`/admin/orders/${o.id}`}>{o.number}</Link>{o.isDemo && <span className="ml-2 text-[10px] uppercase text-champagne-700">demo</span>}<div className="text-[11px] text-graphite-500">{fmtDate(o.createdAt, true)}</div></td><td>{o.customerName}</td><td><StatusPill>{ORDER_STATUS_LABEL[o.status]}</StatusPill></td><td className="text-right">{formatMoney(o.total)}</td></tr>)}
            </tbody></table> : <p className="text-[13px] text-graphite-500">No orders yet.</p>}
          </Section>
        )}
        <Section title="Category performance">
          {catSales.length ? <table className="admin-table"><thead><tr><th>Category</th><th className="text-right">Units</th><th>Data</th></tr></thead><tbody>{catSales.map((c, i) => <tr key={i}><td>{c.name}</td><td className="text-right">{String(c.units)}</td><td>{c.demo ? <span className="text-champagne-700">Demo</span> : "Live"}</td></tr>)}</tbody></table> : <p className="text-[13px] text-graphite-500">No paid orders yet — no performance data to show.</p>}
        </Section>
        {can(user.role, "inventory.view") && (
          <Section title="Low stock" actions={<Link href="/admin/inventory" className="text-[12px] underline">Inventory</Link>}>
            {low.length ? <ul className="space-y-1.5 text-[13px]">{low.slice(0, 10).map((i) => <li key={i.id} className="flex justify-between"><span>{i.product.name} <span className="text-graphite-500">{i.product.sku}</span></span><span>{i.onHand - i.reserved} available</span></li>)}</ul> : <p className="text-[13px] text-graphite-500">All tracked stock above threshold.</p>}
          </Section>
        )}
        <Section title="Integration status">
          <dl className="grid grid-cols-[140px_1fr] gap-y-1.5 text-[13px]">{Object.entries(integrations).map(([k, v]) => <div key={k} className="contents"><dt className="capitalize text-graphite-500">{k.replace(/([A-Z])/g, " $1")}</dt><dd className={/pending|not configured|console|demo|local/i.test(v) ? "text-champagne-700" : "text-success"}>{v}</dd></div>)}</dl>
        </Section>
      </div>
    </div>
  );
}

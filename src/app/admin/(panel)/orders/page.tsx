import Link from "@/components/admin/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/status";
import { releaseExpiredReservations } from "@/lib/orders";
import { AdminHeader, FilterBar, fmtDate } from "@/components/admin/ui";
import { Pagination, StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Orders" };
const OPEN: OrderStatus[] = ["PAYMENT_CONFIRMED", "PROCESSING", "AWAITING_PROCUREMENT", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "SHIPPED"];

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; demo?: string; page?: string }> }) {
  await requireStaff("orders.view");
  await releaseExpiredReservations();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.OrderWhereInput = {
    ...(sp.q ? { OR: [{ number: { contains: sp.q.toUpperCase() } }, { email: { contains: sp.q, mode: "insensitive" } }, { customerName: { contains: sp.q, mode: "insensitive" } }] } : {}),
    ...(sp.status === "open" ? { status: { in: OPEN } } : sp.status ? { status: sp.status as OrderStatus } : {}),
    ...(sp.demo === "live" ? { isDemo: false } : sp.demo === "demo" ? { isDemo: true } : {}),
  };
  const [rows, total] = await Promise.all([prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 30, take: 30, include: { _count: { select: { items: true } } } }), prisma.order.count({ where })]);
  const qs = (p: number) => `/admin/orders?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.demo ? { demo: sp.demo } : {}), page: String(p) })}`;
  return (
    <div>
      <AdminHeader title="Orders" sub={`${total} order(s)`} />
      <FilterBar>
        <input name="q" defaultValue={sp.q} placeholder="Order number, email or name" className="input h-9 w-64 text-[13px]" />
        <select name="status" defaultValue={sp.status ?? ""} className="input h-9 w-52 text-[13px]"><option value="">All statuses</option><option value="open">Open (to fulfil)</option>{Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="demo" defaultValue={sp.demo ?? ""} className="input h-9 w-36 text-[13px]"><option value="">Live + demo</option><option value="live">Live only</option><option value="demo">Demo only</option></select>
      </FilterBar>
      <div className="overflow-x-auto bg-white"><table className="admin-table">
        <thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Items</th><th>Status</th><th className="text-right">Total</th></tr></thead>
        <tbody>{rows.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-medium underline">{o.number}</Link>{o.isDemo && <span className="ml-2 text-[10px] uppercase text-champagne-700">demo</span>}</td><td>{fmtDate(o.createdAt, true)}</td><td>{o.customerName}<div className="text-[11px] text-graphite-500">{o.email}</div></td><td>{o._count.items}</td><td><StatusPill>{ORDER_STATUS_LABEL[o.status]}</StatusPill></td><td className="text-right">{formatMoney(o.total)}</td></tr>)}
        {!rows.length && <tr><td colSpan={6} className="py-8 text-center text-graphite-500">No orders match.</td></tr>}</tbody>
      </table></div>
      <div className="mt-6"><Pagination page={page} pages={Math.ceil(total / 30)} makeHref={qs} /></div>
    </div>
  );
}

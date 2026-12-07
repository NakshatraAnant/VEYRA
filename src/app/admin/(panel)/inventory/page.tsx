import Link from "@/components/admin/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { human } from "@/lib/status";
import { adjustInventory } from "@/app/actions/admin/catalog";
import { AdminHeader, FilterBar, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, F } from "@/components/admin/action-form";

export const metadata = { title: "Inventory" };

export default async function InventoryAdmin({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  const user = await requireStaff("inventory.view");
  const sp = await searchParams;
  const where: Prisma.InventoryWhereInput = { product: { status: { not: "ARCHIVED" }, ...(sp.q ? { OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { sku: { contains: sp.q.toUpperCase() } }] } : {}) } };
  const rows = await prisma.inventory.findMany({ where, include: { product: { select: { id: true, name: true, sku: true, fulfilment: true, isDemo: true } } }, orderBy: { product: { name: "asc" } } });
  const list = sp.filter === "low" ? rows.filter((r) => r.onHand - r.reserved <= r.lowStockThreshold && ["READY_STOCK", "ONE_OF_ONE"].includes(r.product.fulfilment)) : rows;
  const movements = await prisma.inventoryMovement.findMany({ orderBy: { createdAt: "desc" }, take: 25, include: { product: { select: { sku: true, name: true } } } });
  const edit = can(user.role, "inventory.edit");
  // Inventory ageing: days since stock was received, for pieces still on hand.
  const now = Date.now();
  const buckets = [["0–90 days", 0, 90], ["91–180 days", 91, 180], ["181–365 days", 181, 365], ["Over 1 year", 366, Infinity]] as const;
  const onHand = rows.filter((r) => r.onHand > 0 && r.receivedAt);
  const ageing = buckets.map(([label, lo, hi]) => { const inB = onHand.filter((r) => { const d = Math.floor((now - r.receivedAt!.getTime()) / 864e5); return d >= lo && d <= hi; }); return { label, lines: inB.length, units: inB.reduce((s, r) => s + r.onHand, 0) }; });
  return (
    <div className="space-y-6">
      <AdminHeader title="Inventory" sub="Available = on hand − reserved. Reservations are held for 30 minutes during checkout." />
      <FilterBar><input name="q" defaultValue={sp.q} placeholder="Name or SKU" className="input h-9 w-56 text-[13px]" /><select name="filter" defaultValue={sp.filter ?? ""} className="input h-9 w-40 text-[13px]"><option value="">All</option><option value="low">Low stock</option></select></FilterBar>
      {edit && <Section title="Record a stock movement">
        <ActionForm action={adjustInventory} submit="Record movement" className="grid gap-3 md:grid-cols-4 md:items-end md:space-y-0" testId="inventory-form">
          <F label="Product" name="productId" as="select" required options={[["", "Select…"], ...list.map((r) => [r.productId, `${r.product.sku} — ${r.product.name}`] as [string, string])]} className="md:col-span-2" />
          <F label="Movement" name="type" as="select" options={[["RECEIVE", "Receive stock (+)"], ["ADJUST", "Adjust (±, stock count)"], ["RETURN_IN", "Return received → inspection"], ["INSPECT_IN", "Move to inspection"], ["INSPECT_OUT", "Inspection passed → sellable"]]} />
          <F label="Quantity" name="quantity" type="number" required />
          <F label="Reason" name="reason" required className="md:col-span-2" placeholder="e.g. Received from supplier, invoice #" />
          <F label="Ownership (optional)" name="ownership" as="select" options={[["", "Unchanged"], ["OWNED", "Owned"], ["SUPPLIER_HELD", "Supplier-held"], ["CONSIGNMENT", "Consignment"], ["MADE_TO_ORDER", "Made to order"]]} />
          <F label="Location (optional)" name="location" />
        </ActionForm>
      </Section>}
      <div className="overflow-x-auto bg-white"><table className="admin-table">
        <thead><tr><th>Product</th><th>Fulfilment</th><th>Ownership</th><th className="text-right">On hand</th><th className="text-right">Reserved</th><th className="text-right">Available</th><th className="text-right">Sold</th><th className="text-right">Inspection</th><th>Location</th><th>Received</th></tr></thead>
        <tbody>{list.map((r) => { const avail = r.onHand - r.reserved; const tracked = ["READY_STOCK", "ONE_OF_ONE"].includes(r.product.fulfilment); return (
          <tr key={r.id}><td><Link href={`/admin/products/${r.productId}`} className="underline">{r.product.name}</Link><div className="text-[11px] text-graphite-500">{r.product.sku}{r.product.isDemo && " · DEMO"}</div></td><td>{human(r.product.fulfilment)}</td><td>{human(r.ownership)}</td><td className="text-right">{r.onHand}</td><td className="text-right">{r.reserved}</td><td className={`text-right ${tracked && avail <= r.lowStockThreshold ? "font-semibold text-danger" : ""}`}>{tracked ? avail : "n/a"}</td><td className="text-right">{r.sold}</td><td className="text-right">{r.underInspection}</td><td>{r.location ?? "—"}</td><td>{fmtDate(r.receivedAt)}</td></tr>); })}</tbody>
      </table></div>
      <Section title="Inventory ageing">
        <div className="grid gap-3 sm:grid-cols-4" data-testid="inventory-ageing">{ageing.map((a) => <div key={a.label} className="border border-ivory-200 p-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-graphite-500">{a.label}</p><p className="mt-1 font-serif text-2xl">{a.units} <span className="text-[13px] text-graphite-500">unit(s)</span></p><p className="text-[11px] text-graphite-500">{a.lines} product line(s)</p></div>)}</div>
        <p className="mt-2 text-[11px] text-graphite-500">Measured from each line&apos;s last received date. Includes demonstration stock where present.</p>
      </Section>
      <Section title="Recent movements">
        <table className="admin-table"><thead><tr><th>When</th><th>Product</th><th>Type</th><th className="text-right">Qty</th><th>Reason</th></tr></thead><tbody>{movements.map((m) => <tr key={m.id}><td>{fmtDate(m.createdAt, true)}</td><td>{m.product.sku}</td><td>{human(m.type)}</td><td className="text-right">{m.quantity}</td><td>{m.reason}</td></tr>)}</tbody></table>
      </Section>
    </div>
  );
}

import Link from "@/components/admin/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatMoney } from "@/lib/money";
import { human } from "@/lib/status";
import { AdminHeader, FilterBar } from "@/components/admin/ui";
import { StatusPill, Pagination } from "@/components/ui/primitives";

export const metadata = { title: "Products" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string; page?: string }> }) {
  const user = await requireStaff("products.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ProductWhereInput = {
    ...(sp.q ? { OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { sku: { contains: sp.q.toUpperCase() } }] } : {}),
    ...(sp.status ? { status: sp.status as never } : {}), ...(sp.category ? { categoryId: sp.category } : {}),
  };
  const [rows, total, cats] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * 30, take: 30, include: { category: true, inventory: true, verification: true, media: { where: { type: "IMAGE" }, take: 1, orderBy: { sortOrder: "asc" } } } }),
    prisma.product.count({ where }), prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  const qs = (p: number) => `/admin/products?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.category ? { category: sp.category } : {}), page: String(p) })}`;
  return (
    <div>
      <AdminHeader title="Products" sub={`${total} product(s)`} actions={can(user.role, "products.edit") && <Link href="/admin/products/new" className="btn-primary btn-sm" data-testid="new-product">New product</Link>} />
      <FilterBar>
        <input name="q" defaultValue={sp.q} placeholder="Name or SKU" className="input h-9 w-56 text-[13px]" />
        <select name="status" defaultValue={sp.status ?? ""} className="input h-9 w-40 text-[13px]"><option value="">All statuses</option><option>DRAFT</option><option>PUBLISHED</option><option>ARCHIVED</option></select>
        <select name="category" defaultValue={sp.category ?? ""} className="input h-9 w-48 text-[13px]"><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </FilterBar>
      <div className="overflow-x-auto bg-white"><table className="admin-table">
        <thead><tr><th></th><th>Product</th><th>Category</th><th>Status</th><th>Fulfilment</th><th className="text-right">Price</th><th className="text-right">Stock</th><th>Verified</th></tr></thead>
        <tbody>{rows.map((p) => { const v = p.verification; const passed = v ? [v.inspection, v.documentation, v.treatmentDisclosure, v.specificationReview, v.imageReview].filter((x) => x === "PASSED" || x === "NOT_APPLICABLE").length : 0; return (
          <tr key={p.id}>
            <td className="w-12">{p.media[0] && <img src={p.media[0].url} alt="" className="h-10 w-10 object-cover" />}</td>
            <td><Link href={`/admin/products/${p.id}`} className="font-medium underline">{p.name}</Link><div className="text-[11px] text-graphite-500">{p.sku}{p.isDemo && " · DEMO"}</div></td>
            <td>{p.category.name}</td>
            <td><StatusPill tone={p.status === "PUBLISHED" ? "good" : p.status === "DRAFT" ? "warn" : "neutral"}>{human(p.status)}</StatusPill></td>
            <td>{human(p.fulfilment)}</td>
            <td className="text-right">{formatMoney(p.price)}</td>
            <td className="text-right">{p.inventory ? `${p.inventory.onHand - p.inventory.reserved}/${p.inventory.onHand}` : "—"}</td>
            <td>{passed}/5</td>
          </tr>); })}</tbody>
      </table></div>
      <div className="mt-6"><Pagination page={page} pages={Math.ceil(total / 30)} makeHref={qs} /></div>
    </div>
  );
}

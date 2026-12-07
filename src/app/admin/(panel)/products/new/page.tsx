import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { saveProduct } from "@/app/actions/admin/catalog";
import { AdminHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const user = await requireStaff("products.edit");
  const [categories, collections, suppliers] = await Promise.all([prisma.category.findMany({ orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] }), prisma.collection.findMany(), prisma.supplier.findMany({ where: { isActive: true }, select: { id: true, name: true } })]);
  return (
    <div className="max-w-6xl">
      <Link href="/admin/products" className="text-[12px] underline">← Products</Link>
      <AdminHeader title="New product" sub="Products are created as drafts. Add images and verification, then publish." />
      <div className="admin-card"><ProductForm action={saveProduct.bind(null, null)} categories={categories} collections={collections} suppliers={suppliers} showCosts={can(user.role, "costs.view")} /></div>
    </div>
  );
}

import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { human } from "@/lib/status";
import { AdminHeader } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Suppliers" };

export default async function SuppliersAdmin() {
  const user = await requireStaff("suppliers.view");
  const rows = await prisma.supplier.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div>
      <AdminHeader title="Suppliers" sub="Supplier records are internal. Demonstration suppliers are fictional." actions={can(user.role, "suppliers.edit") && <Link href="/admin/suppliers/new" className="btn-primary btn-sm">New supplier</Link>} />
      <div className="overflow-x-auto bg-white"><table className="admin-table"><thead><tr><th>Supplier</th><th>Country</th><th>Specialisation</th><th>Verification</th><th className="text-right">Products</th><th>Active</th></tr></thead><tbody>
        {rows.map((s) => <tr key={s.id}><td><Link href={`/admin/suppliers/${s.id}`} className="font-medium underline">{s.name}</Link>{s.isDemo && <span className="ml-2 text-[10px] uppercase text-champagne-700">demo</span>}<div className="text-[11px] text-graphite-500">{s.contactName}</div></td><td>{s.country}</td><td>{s.specialisation}</td><td><StatusPill tone={s.verificationStatus === "VERIFIED" ? "good" : "warn"}>{human(s.verificationStatus)}</StatusPill></td><td className="text-right">{s._count.products}</td><td>{s.isActive ? "Yes" : "No"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}

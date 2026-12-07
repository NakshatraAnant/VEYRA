import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { AdminHeader, FilterBar, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Audit log" };

export default async function AuditAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaff("audit.view");
  const { q } = await searchParams;
  const rows = await prisma.auditLog.findMany({ where: q ? { OR: [{ action: { contains: q } }, { entityType: { contains: q, mode: "insensitive" } }, { entityId: q }] } : {}, orderBy: { createdAt: "desc" }, take: 200, include: { actor: { select: { name: true, email: true } } } });
  return (
    <div>
      <AdminHeader title="Audit log" sub="Most recent 200 entries" />
      <FilterBar><input name="q" defaultValue={q} placeholder="Action, entity or id" className="input h-9 w-64 text-[13px]" /></FilterBar>
      <div className="overflow-x-auto bg-white"><table className="admin-table"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead><tbody>
        {rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap">{fmtDate(r.createdAt, true)}</td><td>{r.actor?.name ?? "System"}</td><td><code>{r.action}</code></td><td>{r.entityType}<div className="text-[11px] text-graphite-500">{r.entityId}</div></td><td className="max-w-md break-all text-[11px]">{r.meta ? JSON.stringify(r.meta) : ""}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}

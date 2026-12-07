import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/rbac";
import { inviteStaff, updateUserRole } from "@/app/actions/admin/content";
import { AdminHeader, FilterBar, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";

export const metadata = { title: "Users & roles" };

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; scope?: string }> }) {
  const me = await requireStaff("users.manage");
  const sp = await searchParams;
  const users = await prisma.user.findMany({ where: { ...(sp.scope === "customers" ? { role: "CUSTOMER" } : { role: { not: "CUSTOMER" } }), ...(sp.q ? { OR: [{ email: { contains: sp.q, mode: "insensitive" } }, { name: { contains: sp.q, mode: "insensitive" } }] } : {}) }, orderBy: { createdAt: "asc" }, take: 200 });
  const roles = Object.entries(ROLE_LABELS) as [string, string][];
  return (
    <div className="space-y-6">
      <AdminHeader title="Users & roles" sub="Staff access is role-based. All changes are audited." />
      <Section title="Invite staff member">
        <ActionForm action={inviteStaff} submit="Send invitation" className="grid gap-3 md:grid-cols-4 md:items-end md:space-y-0">
          <F label="Name" name="name" required /><F label="Email" name="email" type="email" required /><F label="Role" name="role" as="select" options={roles.filter(([r]) => r !== "CUSTOMER")} />
        </ActionForm>
        <p className="mt-2 text-[12px] text-graphite-500">The invitee receives a one-time password set-up link (valid 48 hours). Passwords are never shown or emailed.</p>
      </Section>
      <FilterBar><input name="q" defaultValue={sp.q} placeholder="Name or email" className="input h-9 w-56 text-[13px]" /><select name="scope" defaultValue={sp.scope ?? ""} className="input h-9 w-36 text-[13px]"><option value="">Staff</option><option value="customers">Customers</option></select></FilterBar>
      <div className="overflow-x-auto bg-white"><table className="admin-table"><thead><tr><th>User</th><th>Last sign-in</th><th>Role & access</th></tr></thead><tbody>
        {users.map((u) => <tr key={u.id}><td>{u.name}{u.id === me.id && " (you)"}<div className="text-[11px] text-graphite-500">{u.email}</div></td><td>{fmtDate(u.lastLoginAt, true)}</td><td>
          <ActionForm action={updateUserRole.bind(null, u.id)} submit="Update" className="flex flex-wrap items-end gap-3 space-y-0"><F label="Role" name="role" as="select" defaultValue={u.role} options={roles} /><div className="pb-2"><Check label="Active" name="isActive" defaultChecked={u.isActive} /></div></ActionForm>
        </td></tr>)}
      </tbody></table></div>
    </div>
  );
}

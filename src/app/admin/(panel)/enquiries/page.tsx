import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { human } from "@/lib/status";
import { AdminHeader, FilterBar, fmtDate } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Enquiries" };
type Row = { kind: string; id: string; ref: string; name: string; email: string; summary: string; status: string; assignee: string | null; followUpAt: Date | null; createdAt: Date };
const CLOSED = ["CLOSED", "CANCELLED", "DELIVERED", "RESOLVED", "COMPLETED", "CUSTOMER_DECLINED"];

export default async function EnquiryCentre({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string; state?: string; mine?: string }> }) {
  const user = await requireStaff("enquiries.view");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const text = (fields: string[]) => (q ? { OR: fields.map((f) => ({ [f]: { contains: q, mode: "insensitive" as const } })) } : {});
  const mine = sp.mine ? { assignedToId: user.id } : {};
  const inc = { assignedTo: { select: { name: true } } };
  const want = (k: string) => !sp.kind || sp.kind === k;
  const [b, s, c, a] = await Promise.all([
    want("bespoke") ? prisma.bespokeProject.findMany({ where: { ...text(["ref", "name", "email", "category"]), ...mine }, include: inc, orderBy: { createdAt: "desc" }, take: 200 }) : [],
    want("sourcing") ? prisma.sourcingRequest.findMany({ where: { ...text(["ref", "name", "email", "gemstone"]), ...mine }, include: inc, orderBy: { createdAt: "desc" }, take: 200 }) : [],
    want("concierge") ? prisma.conciergeEnquiry.findMany({ where: { ...text(["ref", "name", "email", "message"]), ...mine }, include: inc, orderBy: { createdAt: "desc" }, take: 200 }) : [],
    want("appointment") ? prisma.appointment.findMany({ where: { ...text(["ref", "name", "email", "purpose"]), ...mine }, include: inc, orderBy: { createdAt: "desc" }, take: 200 }) : [],
  ]);
  let rows: Row[] = [
    ...b.map((x) => ({ kind: "bespoke", id: x.id, ref: x.ref, name: x.name, email: x.email, summary: `${x.category}${x.gemstone ? ` · ${x.gemstone}` : ""}`, status: x.status, assignee: x.assignedTo?.name ?? null, followUpAt: x.followUpAt, createdAt: x.createdAt })),
    ...s.map((x) => ({ kind: "sourcing", id: x.id, ref: x.ref, name: x.name, email: x.email, summary: `${x.gemstone}${x.shape ? ` · ${x.shape}` : ""}${x.isTrade ? " · trade" : ""}`, status: x.status, assignee: x.assignedTo?.name ?? null, followUpAt: x.followUpAt, createdAt: x.createdAt })),
    ...c.map((x) => ({ kind: "concierge", id: x.id, ref: x.ref, name: x.name, email: x.email, summary: `${human(x.type)} · ${x.message.slice(0, 60)}`, status: x.status, assignee: x.assignedTo?.name ?? null, followUpAt: x.followUpAt, createdAt: x.createdAt })),
    ...a.map((x) => ({ kind: "appointment", id: x.id, ref: x.ref, name: x.name, email: x.email, summary: `${human(x.mode)} · ${x.preferredDate.toLocaleDateString("en-IN")} ${x.preferredSlot}`, status: x.status, assignee: x.assignedTo?.name ?? null, followUpAt: x.followUpAt, createdAt: x.createdAt })),
  ];
  if (sp.state === "open") rows = rows.filter((r) => !CLOSED.includes(r.status));
  if (sp.state === "closed") rows = rows.filter((r) => CLOSED.includes(r.status));
  if (sp.state === "due") rows = rows.filter((r) => r.followUpAt && r.followUpAt <= new Date(Date.now() + 864e5));
  rows.sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime());
  return (
    <div>
      <AdminHeader title="Enquiries centre" sub="Bespoke, sourcing, concierge and appointments in one place. Trade applications are under Trade." />
      <FilterBar>
        <input name="q" defaultValue={sp.q} placeholder="Ref, name, email, keyword" className="input h-9 w-60 text-[13px]" />
        <select name="kind" defaultValue={sp.kind ?? ""} className="input h-9 w-40 text-[13px]"><option value="">All types</option><option value="bespoke">Bespoke</option><option value="sourcing">Sourcing</option><option value="concierge">Concierge</option><option value="appointment">Appointments</option></select>
        <select name="state" defaultValue={sp.state ?? ""} className="input h-9 w-40 text-[13px]"><option value="">Any state</option><option value="open">Open</option><option value="due">Follow-up due</option><option value="closed">Closed</option></select>
        <label className="flex h-9 items-center gap-2"><input type="checkbox" name="mine" value="1" defaultChecked={!!sp.mine} className="accent-onyx" /> Assigned to me</label>
      </FilterBar>
      <div className="overflow-x-auto bg-white"><table className="admin-table" data-testid="enquiry-table">
        <thead><tr><th>Ref</th><th>Type</th><th>Customer</th><th>Summary</th><th>Status</th><th>Assigned</th><th>Follow-up</th><th>Received</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.kind + r.id}><td><Link href={`/admin/enquiries/${r.kind}/${r.id}`} className="font-medium underline">{r.ref}</Link></td><td className="capitalize">{r.kind}</td><td>{r.name}<div className="text-[11px] text-graphite-500">{r.email}</div></td><td className="max-w-xs">{r.summary}</td><td><StatusPill tone={CLOSED.includes(r.status) ? "neutral" : "gold"}>{human(r.status)}</StatusPill></td><td>{r.assignee ?? <span className="text-graphite-500">—</span>}</td><td className={r.followUpAt && r.followUpAt < new Date() ? "text-danger" : ""}>{fmtDate(r.followUpAt)}</td><td>{fmtDate(r.createdAt)}</td></tr>)}
        {!rows.length && <tr><td colSpan={8} className="py-8 text-center text-graphite-500">No enquiries match.</td></tr>}</tbody>
      </table></div>
    </div>
  );
}

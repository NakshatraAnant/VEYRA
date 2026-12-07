import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { human } from "@/lib/status";
import { reviewReturn } from "@/app/actions/admin/orders";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Returns & refunds" };
const NEXT: Record<string, string[]> = { REQUESTED: ["APPROVED", "REJECTED"], APPROVED: ["RECEIVED", "REJECTED"], RECEIVED: ["INSPECTED"], INSPECTED: ["COMPLETED"] };

export default async function ReturnsAdmin() {
  await requireStaff("refunds.manage");
  const [returns, refunds] = await Promise.all([
    prisma.returnRequest.findMany({ orderBy: { createdAt: "desc" }, include: { order: { select: { id: true, number: true, total: true, customerName: true, isDemo: true } } }, take: 100 }),
    prisma.refund.findMany({ orderBy: { createdAt: "desc" }, include: { order: { select: { id: true, number: true } } }, take: 50 }),
  ]);
  return (
    <div className="space-y-6">
      <AdminHeader title="Returns & refunds" sub="Returns move Requested → Approved → Received (stock to inspection) → Inspected → Completed. Refunds are raised from the order page." />
      <div className="grid gap-4 lg:grid-cols-2">
        {returns.map((r) => (
          <Section key={r.id} title={`${r.order.number} — ${r.reason}`} actions={<StatusPill tone="gold">{human(r.status)}</StatusPill>}>
            <p className="text-[13px]">{r.order.customerName} · <Link href={`/admin/orders/${r.order.id}`} className="underline">order</Link> · {formatMoney(r.order.total)} · {fmtDate(r.createdAt, true)}{r.order.isDemo && " · DEMO"}</p>
            {r.details && <p className="mt-2 text-[13px] text-graphite">{r.details}</p>}
            {r.evidenceUrls.length > 0 && <div className="mt-2 flex gap-2">{r.evidenceUrls.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="Customer evidence" className="h-16 w-16 object-cover" /></a>)}</div>}
            {r.inspectionNotes && <p className="mt-2 text-[12px]"><strong>Inspection:</strong> {r.inspectionNotes} {r.refundEligible != null && `· Refund eligible: ${r.refundEligible ? "yes" : "no"}`}</p>}
            {NEXT[r.status] && <ActionForm action={reviewReturn.bind(null, r.id)} submit="Update return" className="mt-4 grid gap-3 sm:grid-cols-2 sm:space-y-0">
              <F label="Move to" name="status" as="select" options={NEXT[r.status]} /><F label="Inspection notes" name="inspectionNotes" />
              {r.status === "RECEIVED" && <Check label="Eligible for refund" name="refundEligible" />}
            </ActionForm>}
          </Section>
        ))}
        {!returns.length && <p className="text-[13px] text-graphite-500">No return requests.</p>}
      </div>
      <Section title="Refunds">
        <table className="admin-table"><thead><tr><th>Order</th><th>Amount</th><th>Status</th><th>Reference</th><th>Note</th><th>Raised</th></tr></thead><tbody>
          {refunds.map((f) => <tr key={f.id}><td><Link className="underline" href={`/admin/orders/${f.order.id}`}>{f.order.number}</Link></td><td>{formatMoney(f.amount)}</td><td>{human(f.status)}</td><td>{f.providerRefundId ?? "—"}</td><td className="max-w-xs text-[12px]">{f.note}</td><td>{fmtDate(f.createdAt)}</td></tr>)}
          {!refunds.length && <tr><td colSpan={6} className="text-graphite-500">No refunds.</td></tr>}
        </tbody></table>
      </Section>
    </div>
  );
}

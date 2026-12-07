import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { human } from "@/lib/status";
import { formatMoney } from "@/lib/money";
import { createQuotation, decideTrade, recordTradeOrder, updateEnquiry, updateTradeAccount, updateTradeRequirement } from "@/app/actions/admin/enquiries";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Trade" };

export default async function TradeAdmin() {
  const user = await requireStaff("trade.view");
  const edit = can(user.role, "trade.edit");
  const [apps, accounts, reqs] = await Promise.all([
    prisma.tradeApplication.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.tradeAccount.findMany({ include: { user: { select: { name: true, email: true } }, application: { select: { companyName: true, ref: true } }, orders: { select: { id: true, number: true, total: true, status: true, isDemo: true }, orderBy: { createdAt: "desc" } } }, orderBy: { createdAt: "desc" } }),
    prisma.tradeRequirement.findMany({ orderBy: { createdAt: "desc" }, include: { account: { include: { application: { select: { companyName: true } }, user: { select: { name: true } } } } }, take: 100 }),
  ]);
  const [quotes, activity] = await Promise.all([
    prisma.quotation.findMany({ where: { entityType: "TRADE" } }),
    prisma.activity.findMany({ where: { entityType: "TRADE", entityId: { in: reqs.map((r) => r.id) } }, orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } }),
  ]);
  const pending = apps.filter((a) => a.status === "SUBMITTED" || a.status === "UNDER_REVIEW");
  return (
    <div className="space-y-6">
      <AdminHeader title="Trade" sub={`${pending.length} application(s) awaiting review · ${accounts.length} account(s)`} />
      <Section title="Applications">
        <div className="space-y-4">{apps.map((a) => (
          <details key={a.id} className="border border-ivory-200 p-4" open={a.status === "SUBMITTED"} data-testid="trade-application">
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 text-[14px]"><span><strong>{a.ref}</strong> · {a.companyName} · {a.businessType}</span><StatusPill tone={a.status === "APPROVED" ? "good" : a.status === "REJECTED" ? "bad" : "gold"}>{human(a.status)}</StatusPill></summary>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-[150px_1fr]"><dt className="text-graphite-500">Contact</dt><dd>{a.contactName} · {a.email} · {a.phone}</dd><dt className="text-graphite-500">GSTIN</dt><dd>{a.gstin ?? "Not provided"} <span className="text-[11px] text-graphite-500">(format checked only — verify on the GST portal)</span></dd><dt className="text-graphite-500">Country</dt><dd>{a.country}</dd>{a.website && <><dt className="text-graphite-500">Website</dt><dd>{a.website}</dd></>}<dt className="text-graphite-500">Interests</dt><dd>{a.interests.join(", ") || "—"}</dd><dt className="text-graphite-500">Requirements</dt><dd className="whitespace-pre-wrap">{a.requirements}</dd><dt className="text-graphite-500">Received</dt><dd>{fmtDate(a.createdAt, true)}</dd>{a.reviewNotes && <><dt className="text-graphite-500">Review notes</dt><dd>{a.reviewNotes}</dd></>}</dl>
            {edit && (a.status === "SUBMITTED" || a.status === "UNDER_REVIEW") && <div className="mt-4 grid gap-4 md:grid-cols-2">
              <ActionForm action={decideTrade.bind(null, a.id)} submit="Submit decision" testId="trade-decision" className="border-t border-ivory-200 pt-4">
                <F label="Decision" name="decision" as="select" options={[["APPROVED", "Approve"], ["REJECTED", "Reject"]]} />
                <div className="grid grid-cols-2 gap-3"><F label="Trade discount %" name="discountPercent" type="number" step="0.5" defaultValue={10} /><F label="Tier" name="tier" as="select" options={["STANDARD", "PREFERRED", "PARTNER"]} /></div>
                <F label="Review notes" name="reviewNotes" />
                <Check label="I have verified the business details (GSTIN / registration)" name="verifiedBusiness" />
              </ActionForm>
              {a.status === "SUBMITTED" && <ActionForm action={updateEnquiry.bind(null, "trade", a.id)} submit="Mark under review" submitClass="btn-outline btn-sm" className="border-t border-ivory-200 pt-4"><input type="hidden" name="status" value="UNDER_REVIEW" /><F label="Note" name="note" /></ActionForm>}
            </div>}
          </details>
        ))}{!apps.length && <p className="text-[13px] text-graphite-500">No applications.</p>}</div>
      </Section>
      <Section title="Trade accounts">
        <table className="admin-table"><thead><tr><th>Account</th><th>Tier</th><th>Discount</th><th>Status</th><th>Online orders</th><th></th></tr></thead><tbody>
          {accounts.map((t) => <tr key={t.id}><td>{t.application?.companyName ?? t.user.name}<div className="text-[11px] text-graphite-500">{t.user.email}</div></td><td>{human(t.tier)}</td><td>{Number(t.discountPercent)}%</td><td>{human(t.status)}</td><td className="text-[12px]">{t.orders.length ? <>{t.orders.length} · {formatMoney(t.orders.filter((o) => !["CANCELLED", "PENDING_PAYMENT"].includes(o.status)).reduce((s, o) => s + Number(o.total), 0))} paid{t.orders.some((o) => o.isDemo) && " (incl. demo)"}<div>{t.orders.slice(0, 3).map((o) => <Link key={o.id} href={`/admin/orders/${o.id}`} className="mr-2 underline">{o.number}</Link>)}</div></> : "—"}</td><td>{edit && <ActionForm action={updateTradeAccount.bind(null, t.id)} submit="Update" className="flex flex-wrap items-end gap-2 space-y-0"><F label="Disc %" name="discountPercent" type="number" step="0.5" defaultValue={Number(t.discountPercent)} className="w-20" /><F label="Tier" name="tier" as="select" defaultValue={t.tier} options={["STANDARD", "PREFERRED", "PARTNER"]} /><F label="Status" name="status" as="select" defaultValue={t.status} options={["ACTIVE", "SUSPENDED"]} /></ActionForm>}</td></tr>)}
          {!accounts.length && <tr><td colSpan={6} className="text-graphite-500">No trade accounts yet.</td></tr>}
        </tbody></table>
      </Section>
      <Section title="Trade requirements">
        <div className="space-y-4">{reqs.map((r) => <div key={r.id} className="border border-ivory-200 p-4 text-[13px]">
          <div className="flex flex-wrap justify-between gap-2"><strong>{r.ref} · {human(r.type)}{r.quantity ? ` · qty ${r.quantity}` : ""} · {r.account.application?.companyName ?? r.account.user.name}</strong><StatusPill>{human(r.status)}</StatusPill></div>
          <p className="mt-2 whitespace-pre-wrap">{r.details}</p>
          {quotes.filter((q) => q.entityId === r.id).map((q) => <p key={q.id} className="mt-1 text-graphite-500">Quotation {q.ref}: {formatMoney(q.amount)} · {human(q.status)}</p>)}
          {edit && <div className="mt-3 grid gap-4 md:grid-cols-2">
            <ActionForm action={updateTradeRequirement.bind(null, r.id)} submit="Update status" className="flex items-end gap-2 space-y-0"><F label="Status" name="status" as="select" defaultValue={r.status} options={["NEW", "IN_PROGRESS", "QUOTED", "ORDERED", "FULFILLED", "CLOSED"]} /></ActionForm>
            <ActionForm action={createQuotation.bind(null, "TRADE", r.id)} submit="Quote" className="grid grid-cols-2 gap-2 space-y-0"><F label="Title" name="title" required /><F label="Amount ₹" name="amount" type="number" step="0.01" required /><F label="Valid until" name="validUntil" type="date" /><div className="flex items-end pb-2"><Check label="Send now" name="send" /></div></ActionForm>
            {quotes.some((q) => q.entityId === r.id && q.status === "ACCEPTED") && r.status !== "ORDERED" && (
              <ActionForm action={recordTradeOrder.bind(null, r.id)} submit="Record trade order" testId="trade-order" className="grid grid-cols-2 gap-2 space-y-0 md:col-span-2">
                <F label="Accepted quotation" name="quotationId" as="select" options={quotes.filter((q) => q.entityId === r.id && q.status === "ACCEPTED").map((q) => [q.id, `${q.ref} · ${formatMoney(q.amount)}`] as [string, string])} />
                <F label="Customer PO / order ref" name="poNumber" required />
                <F label="Invoice ref (optional)" name="invoiceRef" />
              </ActionForm>
            )}
          </div>}
          {activity.filter((a) => a.entityId === r.id).length > 0 && <ul className="mt-3 space-y-1 border-t border-ivory-200 pt-2 text-[12px] text-graphite-600">{activity.filter((a) => a.entityId === r.id).map((a) => <li key={a.id}>{fmtDate(a.createdAt, true)} · {a.message}{a.actor ? ` — ${a.actor.name}` : ""}</li>)}</ul>}
        </div>)}{!reqs.length && <p className="text-[13px] text-graphite-500">No requirements.</p>}</div>
      </Section>
    </div>
  );
}

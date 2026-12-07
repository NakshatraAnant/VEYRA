import Link from "@/components/admin/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatMoney, toMinor } from "@/lib/money";
import { BESPOKE_FLOW, canTransitionBespoke, human } from "@/lib/status";
import { addSourcingOption, createQuotation, recordBespokeApproval, recordBespokeQc, recordSourcingDecision, sendQuotation, setSourcingOptionStatus, updateEnquiry, uploadBespokeFile, type EnquiryKind } from "@/app/actions/admin/enquiries";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Enquiry" };
const STATUSES: Record<string, string[]> = {
  sourcing: ["NEW", "UNDER_REVIEW", "SOURCING", "OPTIONS_PROPOSED", "QUOTATION_SENT", "CUSTOMER_ACCEPTED", "CUSTOMER_DECLINED", "PROCURING", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED"],
  concierge: ["NEW", "IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED", "CLOSED"],
  appointment: ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"],
};
const dt = (d?: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default async function EnquiryDetail({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const user = await requireStaff("enquiries.view");
  const { kind, id } = await params;
  if (!["bespoke", "sourcing", "concierge", "appointment"].includes(kind)) notFound();
  const k = kind as EnquiryKind;
  const rec: Record<string, any> | null = // eslint-disable-line @typescript-eslint/no-explicit-any
    k === "bespoke" ? await prisma.bespokeProject.findUnique({ where: { id }, include: { files: true } })
    : k === "sourcing" ? await prisma.sourcingRequest.findUnique({ where: { id }, include: { options: { include: { supplier: { select: { name: true } } }, orderBy: { createdAt: "asc" } } } })
    : k === "concierge" ? await prisma.conciergeEnquiry.findUnique({ where: { id }, include: { product: { select: { name: true, slug: true } } } })
    : await prisma.appointment.findUnique({ where: { id } });
  if (!rec) notFound();
  const entity = k.toUpperCase();
  const [staff, activity, quotes, suppliers] = await Promise.all([
    prisma.user.findMany({ where: { role: { not: "CUSTOMER" }, isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.activity.findMany({ where: { entityType: entity, entityId: id }, orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } }),
    prisma.quotation.findMany({ where: { entityType: entity, entityId: id }, orderBy: { createdAt: "desc" } }),
    k === "sourcing" ? prisma.supplier.findMany({ where: { isActive: true }, select: { id: true, name: true } }) : [],
  ]);
  const edit = can(user.role, "enquiries.edit"); const costs = can(user.role, "costs.view");
  const statusOptions = k === "bespoke" ? [rec.status, ...[...BESPOKE_FLOW, "CANCELLED" as const].filter((s) => canTransitionBespoke(rec.status, s, { approvalRecorded: !!rec.approvalRecordedAt, qcPassed: !!rec.qcPassedAt }))] : STATUSES[k];
  const skip = new Set(["id", "ref", "status", "userId", "assignedToId", "createdAt", "updatedAt", "files", "options", "product", "productId", "approvalRecordedAt", "approvalNote", "qcPassedAt", "qcNotes", "followUpAt", "customerDecision"]);
  const fields = Object.entries(rec).filter(([key, v]) => !skip.has(key) && v != null && v !== "" && !(Array.isArray(v) && !v.length));
  const show = (v: unknown) => v instanceof Date ? fmtDate(v, true) : typeof v === "object" && v && "toFixed" in (v as object) ? String(v) : Array.isArray(v) ? v.join(", ") : String(v);
  return (
    <div className="max-w-6xl space-y-6">
      <Link href="/admin/enquiries" className="text-[12px] underline">← Enquiries</Link>
      <AdminHeader title={`${rec.ref}`} sub={<><span className="capitalize">{k}</span> · {rec.name} · received {fmtDate(rec.createdAt, true)} · <StatusPill tone="gold">{human(rec.status)}</StatusPill></>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Details" className="lg:col-span-2">
          <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-[160px_1fr]">{fields.map(([key, v]) => <div key={key} className="contents"><dt className="capitalize text-graphite-500">{key.replace(/([A-Z])/g, " $1")}</dt><dd className="whitespace-pre-wrap">{show(v)}</dd></div>)}
            {rec.product && <><dt className="text-graphite-500">Product</dt><dd><Link className="underline" href={`/product/${rec.product.slug}`}>{rec.product.name}</Link></dd></>}</dl>
          {k === "bespoke" && rec.files.length > 0 && <div className="mt-5"><p className="text-[11px] font-semibold uppercase tracking-wider text-graphite-500">Files</p><ul className="mt-2 flex flex-wrap gap-3 text-[12px]">{rec.files.map((f: { id: string; url: string; name: string; kind: string }) => <li key={f.id}><a href={f.url} target="_blank" rel="noopener noreferrer" className="underline">{f.name}</a> <span className="text-graphite-500">({f.kind.toLowerCase()})</span></li>)}</ul></div>}
        </Section>
        <Section title="Manage">
          {edit ? <ActionForm action={updateEnquiry.bind(null, k, id)} submit="Save" testId="enquiry-update">
            <F label="Status" name="status" as="select" defaultValue={rec.status} options={statusOptions.map((s: string) => [s, human(s)] as [string, string])} />
            <F label="Assigned to" name="assignedToId" as="select" defaultValue={rec.assignedToId ?? ""} options={[["", "Unassigned"], ...staff.map((s) => [s.id, s.name] as [string, string])]} />
            <F label="Follow-up" name="followUpAt" type="datetime-local" defaultValue={dt(rec.followUpAt)} />
            {k === "bespoke" && <F label="Consultation" name="consultationAt" type="datetime-local" defaultValue={dt(rec.consultationAt)} />}
            <F label="Internal note" name="note" as="textarea" rows={3} />
            <Check label="Email the customer about a status change" name="notifyCustomer" />
          </ActionForm> : <p className="text-[13px]">Read-only.</p>}
          {k === "bespoke" && <p className="mt-4 text-[12px] text-graphite-500">Manufacturing is blocked until approval is recorded; dispatch is blocked until QC is recorded.</p>}
        </Section>
      </div>

      {k === "bespoke" && edit && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Section title="Customer approval">{rec.approvalRecordedAt ? <p className="text-[13px] text-success">Recorded {fmtDate(rec.approvalRecordedAt, true)} — {rec.approvalNote}</p> : <ActionForm action={recordBespokeApproval.bind(null, id)} submit="Record approval" testId="record-approval"><F label="How was approval given?" name="approvalNote" required placeholder="Signed quotation QUO-… received by email on …" /></ActionForm>}</Section>
          <Section title="Quality inspection">{rec.qcPassedAt ? <p className="text-[13px] text-success">Passed {fmtDate(rec.qcPassedAt, true)} — {rec.qcNotes}</p> : <ActionForm action={recordBespokeQc.bind(null, id)} submit="Record QC pass"><F label="QC notes" name="qcNotes" as="textarea" rows={2} required /></ActionForm>}</Section>
          <Section title="Upload design / proposal"><ActionForm action={uploadBespokeFile.bind(null, id)} submit="Upload"><input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required className="text-[12px]" /><F label="Kind" name="kind" as="select" options={["PROPOSAL", "REFERENCE", "OTHER"]} /></ActionForm></Section>
        </div>
      )}

      {k === "sourcing" && (
        <Section title="Sourcing options">
          {rec.options.length ? <div className="overflow-x-auto"><table className="admin-table mb-4"><thead><tr><th>Option</th><th>Supplier</th>{costs && <th className="text-right">Cost</th>}<th className="text-right">Proposed</th>{costs && <th className="text-right">Margin</th>}<th>Status</th><th></th></tr></thead><tbody>
            {rec.options.map((o: { id: string; description: string; supplier: { name: string } | null; costPrice: unknown; proposedPrice: unknown; status: string }) => { const c = o.costPrice ? toMinor(o.costPrice as never) : null; const p = o.proposedPrice ? toMinor(o.proposedPrice as never) : null; return (
              <tr key={o.id}><td className="max-w-sm">{o.description}</td><td>{o.supplier?.name ?? "—"}</td>{costs && <td className="text-right">{c != null ? formatMoney(c / 100) : "—"}</td>}<td className="text-right">{p != null ? formatMoney(p / 100) : "—"}</td>{costs && <td className="text-right">{c != null && p ? `${Math.round(((p - c) / p) * 100)}%` : "incomplete"}</td>}<td>{human(o.status)}</td>
                <td className="whitespace-nowrap">{edit && <><form action={setSourcingOptionStatus.bind(null, o.id, "SELECTED")} className="inline"><button className="underline">Select</button></form> · <form action={setSourcingOptionStatus.bind(null, o.id, "REJECTED")} className="inline"><button className="underline">Reject</button></form></>}</td></tr>); })}
          </tbody></table></div> : <p className="mb-4 text-[13px] text-graphite-500">No options yet.</p>}
          {edit && <ActionForm action={addSourcingOption.bind(null, id)} submit="Add option" className="grid gap-3 md:grid-cols-4 md:space-y-0" testId="sourcing-option">
            <F label="Description" name="description" required className="md:col-span-2" placeholder="Variety, carat, mm, treatment & basis" />
            <F label="Supplier" name="supplierId" as="select" options={[["", "—"], ...suppliers.map((s) => [s.id, s.name] as [string, string])]} />
            {costs && <F label="Cost (internal)" name="costPrice" type="number" step="0.01" />}
            <F label="Proposed price" name="proposedPrice" type="number" step="0.01" />
            <div className="flex items-end pb-2"><Check label="Mark request as options proposed" name="markProposed" /></div>
          </ActionForm>}
          <div className="mt-6 border-t border-ivory-200 pt-4">
            {rec.customerDecision && <p className="mb-3 text-[13px]"><strong>Customer decision:</strong> {rec.customerDecision}</p>}
            {edit && <ActionForm action={recordSourcingDecision.bind(null, id)} submit="Record decision"><F label="Customer decision" name="customerDecision" placeholder="Accepted option 2 by phone on …" /></ActionForm>}
          </div>
        </Section>
      )}

      {(k === "bespoke" || k === "sourcing") && (
        <Section title="Quotations">
          {quotes.length > 0 && <table className="admin-table mb-4"><thead><tr><th>Ref</th><th>Title</th><th className="text-right">Amount</th><th>Valid until</th><th>Status</th><th></th></tr></thead><tbody>{quotes.map((q) => <tr key={q.id}><td>{q.ref}</td><td>{q.title}</td><td className="text-right">{formatMoney(q.amount)}</td><td>{fmtDate(q.validUntil)}</td><td>{human(q.status)}</td><td>{q.status === "DRAFT" && edit && <form action={sendQuotation.bind(null, q.id)}><button className="underline">Send</button></form>}</td></tr>)}</tbody></table>}
          {edit && <ActionForm action={createQuotation.bind(null, entity as "BESPOKE" | "SOURCING", id)} submit="Create quotation" className="grid gap-3 md:grid-cols-4 md:space-y-0" testId="quotation-form">
            <F label="Title" name="title" required className="md:col-span-2" /><F label="Amount (₹, incl. GST)" name="amount" type="number" step="0.01" required /><F label="Valid until" name="validUntil" type="date" />
            <F label="Notes / terms" name="notes" as="textarea" rows={2} className="md:col-span-3" /><div className="flex items-end pb-2"><Check label="Send to customer now" name="send" /></div>
          </ActionForm>}
        </Section>
      )}

      <Section title="Activity">
        <ul className="space-y-3 text-[13px]">{activity.map((a) => <li key={a.id} className="border-l-2 border-ivory-300 pl-3"><p>{a.message}</p><p className="text-[11px] text-graphite-500">{a.actor?.name ?? "System"} · {human(a.kind)} · {fmtDate(a.createdAt, true)}</p></li>)}{!activity.length && <li className="text-graphite-500">No activity yet.</li>}</ul>
      </Section>
    </div>
  );
}

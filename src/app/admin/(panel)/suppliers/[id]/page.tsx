import Link from "@/components/admin/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { decrypt } from "@/lib/crypto";
import { formatMoney } from "@/lib/money";
import { saveSupplier } from "@/app/actions/admin/catalog";
import { AdminHeader, Section } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";

export const metadata = { title: "Supplier" };

export default async function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff("suppliers.view");
  const { id } = await params;
  const isNew = id === "new";
  const s = isNew ? null : await prisma.supplier.findUnique({ where: { id }, include: { products: { include: { product: { select: { id: true, name: true, sku: true } } } } } });
  if (!isNew && !s) notFound();
  const bankPerm = can(user.role, "suppliers.bank"); const edit = can(user.role, "suppliers.edit"); const costs = can(user.role, "costs.view");
  let bank: string | null = null;
  if (s?.bankDetailsEnc && bankPerm) { try { bank = decrypt(s.bankDetailsEnc); } catch { bank = "Unable to decrypt — check DATA_ENCRYPTION_KEY"; } }
  return (
    <div className="max-w-5xl space-y-6">
      <Link href="/admin/suppliers" className="text-[12px] underline">← Suppliers</Link>
      <AdminHeader title={s?.name ?? "New supplier"} sub={s?.isDemo ? "Demonstration supplier — fictional record" : undefined} />
      <Section title="Supplier record">
        {edit ? <ActionForm action={saveSupplier.bind(null, s?.id ?? null)} submit="Save supplier" className="grid gap-3 md:grid-cols-3 md:space-y-0">
          <F label="Trading name" name="name" required defaultValue={s?.name} /><F label="Legal name" name="legalName" defaultValue={s?.legalName} /><F label="Business type" name="businessType" defaultValue={s?.businessType} />
          <F label="Contact" name="contactName" defaultValue={s?.contactName} /><F label="Email" name="email" type="email" defaultValue={s?.email} /><F label="Phone" name="phone" defaultValue={s?.phone} />
          <F label="Country (ISO-2)" name="country" defaultValue={s?.country ?? "IN"} /><F label="Specialisation" name="specialisation" defaultValue={s?.specialisation} className="md:col-span-2" />
          <F label="Address" name="address" as="textarea" rows={2} defaultValue={s?.address} className="md:col-span-3" />
          <F label="Verification" name="verificationStatus" as="select" defaultValue={s?.verificationStatus ?? "UNVERIFIED"} options={["UNVERIFIED", "PENDING", "VERIFIED", "REJECTED"]} hint="Set Verified only after checking documents" />
          <F label="Commercial terms" name="commercialTerms" as="textarea" rows={2} defaultValue={s?.commercialTerms} className="md:col-span-2" />
          <F label="Performance notes" name="performanceNotes" as="textarea" rows={2} defaultValue={s?.performanceNotes} className="md:col-span-3" />
          {bankPerm ? <F label="Bank details (encrypted at rest)" name="bankDetails" as="textarea" rows={2} placeholder={s?.bankDetailsEnc ? "Leave blank to keep current details" : "Account name, number, IFSC"} className="md:col-span-3" hint="Stored with AES-256-GCM. Visible only to Super Admin and Finance." /> : <p className="text-[12px] text-graphite-500 md:col-span-3">Bank details are restricted to Super Admin and Finance roles.</p>}
          <Check label="Active" name="isActive" defaultChecked={s?.isActive ?? true} />
        </ActionForm> : <p className="text-[13px]">Read-only for your role.</p>}
      </Section>
      {bankPerm && s && <Section title="Bank details (restricted)"><p className="whitespace-pre-wrap font-mono text-[12px]">{bank ?? "None on file"}</p></Section>}
      {s && <Section title="Linked products">
        <table className="admin-table"><thead><tr><th>Product</th><th>Supplier ref</th><th>Lead time</th>{costs && <th className="text-right">Cost</th>}</tr></thead><tbody>
          {s.products.map((l) => <tr key={l.id}><td><Link className="underline" href={`/admin/products/${l.product.id}`}>{l.product.name}</Link> <span className="text-[11px] text-graphite-500">{l.product.sku}</span></td><td>{l.supplierRef ?? "—"}</td><td>{l.leadTimeDays ?? "—"}</td>{costs && <td className="text-right">{l.costPrice ? formatMoney(l.costPrice) : "—"}</td>}</tr>)}
        </tbody></table>
      </Section>}
    </div>
  );
}

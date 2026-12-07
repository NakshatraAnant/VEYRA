import Link from "@/components/admin/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatMoney } from "@/lib/money";
import { human } from "@/lib/status";
import { addDocument, addOption, deleteDocument, deleteMedia, deleteOption, saveProduct, saveVerification, setProductStatus, toggleOption, uploadProductMedia } from "@/app/actions/admin/catalog";
import { AdminHeader, Section } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";
import { ProductForm } from "@/components/admin/product-form";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Edit product" };
const CHECKS = [["inspection", "Physical inspection"], ["documentation", "Documentation reviewed"], ["treatmentDisclosure", "Treatment disclosure"], ["specificationReview", "Specification review"], ["imageReview", "Image accuracy review"], ["certificateReview", "Independent certificate review"]] as const;

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const user = await requireStaff("products.view");
  const { id } = await params; const { created } = await searchParams;
  const p = await prisma.product.findUnique({ where: { id }, include: { gemstones: true, diamond: true, supplierLinks: true, media: { orderBy: { sortOrder: "asc" } }, documents: true, options: { orderBy: [{ dimension: "asc" }, { sortOrder: "asc" }] }, verification: true, inventory: true, category: true } });
  if (!p) notFound();
  const [categories, collections, suppliers] = await Promise.all([prisma.category.findMany({ orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] }), prisma.collection.findMany(), prisma.supplier.findMany({ where: { isActive: true }, select: { id: true, name: true } })]);
  const edit = can(user.role, "products.edit"); const publish = can(user.role, "products.publish");
  const v = p.verification;
  return (
    <div className="max-w-6xl space-y-6">
      <Link href="/admin/products" className="text-[12px] underline">← Products</Link>
      <AdminHeader title={p.name} sub={<>{p.sku} · {p.category.name} · {formatMoney(p.price)} · <StatusPill tone={p.status === "PUBLISHED" ? "good" : "warn"}>{human(p.status)}</StatusPill>{p.isDemo && <> · <StatusPill tone="gold">Demo</StatusPill></>}</>}
        actions={<>
          <Link href={`/product/${p.slug}${p.status === "PUBLISHED" ? "" : "?preview=1"}`} target="_blank" className="btn-outline btn-sm" data-testid="preview-product">Preview</Link>
          {publish && p.status !== "PUBLISHED" && <ActionForm action={setProductStatus.bind(null, p.id, "PUBLISHED")} submit="Publish" submitClass="btn-primary btn-sm" testId="publish" />}
          {publish && p.status === "PUBLISHED" && <ActionForm action={setProductStatus.bind(null, p.id, "DRAFT")} submit="Unpublish" submitClass="btn-outline btn-sm" />}
          {publish && p.status !== "ARCHIVED" && <ActionForm action={setProductStatus.bind(null, p.id, "ARCHIVED")} submit="Archive" submitClass="btn-outline btn-sm" confirm="Archive this product? It will be hidden from the site." />}
        </>} />
      {created && <p className="border border-success/30 bg-success/5 px-4 py-3 text-[13px] text-success" role="status">Product created as a draft. Add images, then publish.</p>}

      <Section title="Images & media">
        <div className="flex flex-wrap gap-3">
          {p.media.map((m) => <figure key={m.id} className="w-32 text-[11px]">{m.type === "VIDEO" ? <video src={m.url} muted playsInline preload="metadata" className="aspect-square w-full border border-ivory-200 bg-onyx object-cover" /> : <img src={m.url} alt={m.alt} className="aspect-square w-full border border-ivory-200 object-cover" />}<figcaption className="mt-1 truncate">{m.label ?? m.alt}</figcaption>{edit && <form action={deleteMedia.bind(null, m.id)}><button className="text-danger underline">Remove</button></form>}</figure>)}
          {!p.media.length && <p className="text-[13px] text-graphite-500">No images yet — at least one is required to publish.</p>}
        </div>
        {edit && <ActionForm action={uploadProductMedia.bind(null, p.id)} submit="Upload" className="mt-5 grid gap-3 md:grid-cols-4 md:items-end md:space-y-0" testId="media-upload">
          <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600" htmlFor="file">Image (JPEG/PNG/WebP, ≤8MB) or MP4 video (≤11MB)</label><input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" required className="text-[12px]" /></div>
          <F label="Alt text" name="alt" required placeholder="Describe the image" /><F label="Label" name="label" placeholder="Front / Profile / Macro" />
        </ActionForm>}
      </Section>

      {edit ? <Section title="Details"><ProductForm action={saveProduct.bind(null, p.id)} p={p} categories={categories} collections={collections} suppliers={suppliers} showCosts={can(user.role, "costs.view")} /></Section> : <Section title="Details"><p className="text-[13px]">Read-only for your role.</p></Section>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="VEYRA Verified checks">
          <p className="mb-4 text-[12px] text-graphite-500">Internal review checklist. These are VEYRA&apos;s own checks — they are shown to customers as such and never as independent authentication.</p>
          {publish ? <ActionForm action={saveVerification.bind(null, p.id)} submit="Save checks">
            <div className="grid gap-3 sm:grid-cols-2">{CHECKS.map(([k, l]) => <F key={k} label={l} name={k} as="select" defaultValue={v?.[k] ?? "PENDING"} options={[["PENDING", "Pending"], ["PASSED", "Passed"], ["FAILED", "Failed"], ["NOT_APPLICABLE", "Not applicable"]]} />)}</div>
            <F label="Reviewer notes" name="notes" as="textarea" rows={3} defaultValue={v?.notes} />
          </ActionForm> : <ul className="text-[13px]">{CHECKS.map(([k, l]) => <li key={k}>{l}: {human(v?.[k] ?? "PENDING")}</li>)}</ul>}
        </Section>

        <Section title="Documents & certificates">
          <ul className="mb-4 space-y-2 text-[13px]">{p.documents.map((d) => <li key={d.id} className="flex items-start justify-between gap-3 border-b border-ivory-200 pb-2"><span><strong>{d.title}</strong> · {human(d.type)}{d.issuer ? ` · ${d.issuer}` : ""}{d.reportNumber ? ` #${d.reportNumber}` : ""}<br /><span className={d.isIndependent ? "text-success" : "text-graphite-500"}>{d.isIndependent ? "Independent laboratory document (staff-checked)" : "VEYRA document — not independent"}</span>{d.url && <> · <a href={d.url} className="underline" target="_blank" rel="noopener noreferrer">File</a></>}</span>{edit && <form action={deleteDocument.bind(null, d.id)}><button className="text-[12px] text-danger underline">Remove</button></form>}</li>)}{!p.documents.length && <li className="text-graphite-500">No documents.</li>}</ul>
          {edit && <ActionForm action={addDocument.bind(null, p.id)} submit="Add document" className="grid gap-3 sm:grid-cols-2 sm:space-y-0">
            <F label="Title" name="title" required /><F label="Type" name="type" as="select" options={["LAB_REPORT", "CERTIFICATE", "APPRAISAL", "CARE_GUIDE", "WARRANTY", "OTHER"]} />
            <F label="Issuer" name="issuer" placeholder="Laboratory name" /><F label="Report number" name="reportNumber" />
            <F label="Issued on" name="issuedAt" type="date" /><F label="Laboratory verification link (https)" name="verifyUrl" />
            <div className="sm:col-span-2"><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600" htmlFor="docfile">File (PDF/image)</label><input id="docfile" name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="text-[12px]" /></div>
            <div className="space-y-2 sm:col-span-2"><Check label="Independent third-party laboratory document" name="isIndependent" /><Check label="I have checked this report against the stone/piece (required for independent documents)" name="staffChecked" /></div>
          </ActionForm>}
        </Section>
      </div>

      <Section title="Configuration options">
        <p className="mb-3 text-[12px] text-graphite-500">Options make the product configurable. “Excludes” lists option codes that cannot be combined with this option.</p>
        {p.options.length > 0 && <div className="overflow-x-auto"><table className="admin-table mb-4"><thead><tr><th>Dimension</th><th>Code</th><th>Label</th><th className="text-right">Δ Price</th><th>Lead +days</th><th>Default</th><th>Excludes</th><th></th></tr></thead><tbody>
          {p.options.map((o) => <tr key={o.id} className={o.available ? "" : "opacity-50"}><td>{human(o.dimension)}</td><td>{o.code}</td><td>{o.label}</td><td className="text-right">{formatMoney(o.priceDelta)}</td><td>{o.leadTimeDays}</td><td>{o.isDefault ? "Yes" : ""}</td><td>{o.excludes.join(", ")}</td><td className="whitespace-nowrap">{edit && <><form action={toggleOption.bind(null, o.id)} className="inline"><button className="underline">{o.available ? "Disable" : "Enable"}</button></form> · <form action={deleteOption.bind(null, o.id)} className="inline"><button className="text-danger underline">Delete</button></form></>}</td></tr>)}
        </tbody></table></div>}
        {edit && <ActionForm action={addOption.bind(null, p.id)} submit="Save option" className="grid gap-3 md:grid-cols-4 md:space-y-0">
          <F label="Dimension" name="dimension" as="select" options={["METAL", "METAL_COLOUR", "GEMSTONE", "DIAMOND_TYPE", "STONE_SHAPE", "SETTING", "RING_SIZE", "VARIATION"]} />
          <F label="Code" name="code" required placeholder="18K_YG" /><F label="Label" name="label" required placeholder="18K Yellow Gold" />
          <F label="Price delta (₹)" name="priceDelta" type="number" step="0.01" defaultValue={0} /><F label="Extra lead time (days)" name="leadTimeDays" type="number" defaultValue={0} />
          <F label="Excludes (codes, comma separated)" name="excludes" /><F label="Swatch colour" name="swatch" placeholder="#D4AF37" />
          <div className="flex items-end pb-2"><Check label="Default for this dimension" name="isDefault" /></div>
        </ActionForm>}
      </Section>

      {p.inventory && <Section title="Inventory" actions={<Link href={`/admin/inventory?q=${p.sku}`} className="text-[12px] underline">Adjust stock</Link>}><p className="text-[13px]">On hand {p.inventory.onHand} · Reserved {p.inventory.reserved} · Sold {p.inventory.sold} · Under inspection {p.inventory.underInspection} · Ownership {human(p.inventory.ownership)}</p></Section>}
    </div>
  );
}

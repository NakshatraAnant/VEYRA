import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { addInspectionMedia, addProductMedia, toggleIllustrative } from "@/app/actions/admin/experience";
import { ActionForm, AdminFlash, Check, F } from "@/components/admin/action-form";
import { AdminHeader, Section, Stat, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Media & 3D assets" };

export default async function MediaAdmin({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const user = await requireStaff("products.edit");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const type = ["IMAGE", "VIDEO", "MODEL_3D", "VIEW_360"].includes(sp.type ?? "") ? (sp.type as "IMAGE") : undefined;
  const where = { ...(type ? { type } : {}), ...(q ? { product: { OR: [{ sku: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] } } : {}) };
  const [media, counts, illustrative, inspection] = await Promise.all([
    prisma.productMedia.findMany({ where, orderBy: [{ productId: "asc" }, { sortOrder: "asc" }], take: 120, include: { product: { select: { name: true, sku: true, slug: true } } } }),
    prisma.productMedia.groupBy({ by: ["type"], _count: true }),
    prisma.productMedia.count({ where: { illustrative: true } }),
    prisma.inspectionMedia.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { orderItem: { select: { sku: true, name: true, order: { select: { number: true } } } } } }),
  ]);
  const n = (t: string) => counts.find((c) => c.type === t)?._count ?? 0;
  return (
    <div className="space-y-6">
      <AdminFlash />
      <AdminHeader title="Media & 3D assets" sub="Every asset is either a capture of the physical piece or marked illustrative; illustrative assets are captioned as such on the product page." />
      <div className="grid gap-3 sm:grid-cols-5">
        <Stat label="Images" value={n("IMAGE")} /><Stat label="Videos" value={n("VIDEO")} /><Stat label="3D models" value={n("MODEL_3D")} /><Stat label="360° spins" value={n("VIEW_360")} />
        <Stat label="Illustrative" value={illustrative} tone={illustrative ? "warn" : undefined} note="Replace with real photography" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Add product media">
          <ActionForm action={addProductMedia} submit="Add media" testId="add-media">
            <div className="grid gap-3 md:grid-cols-2">
              <F label="Product SKU" name="sku" required />
              <F label="Type" name="type" as="select" options={[["IMAGE", "Image"], ["VIDEO", "Video (mp4)"], ["MODEL_3D", "3D model (glb)"], ["VIEW_360", "360° sprite sheet"]]} />
              <F label="Capture" name="captureType" as="select" options={["PHOTO", "MACRO", "LIFESTYLE", "SPIN_360", "VIDEO", "MODEL", "ILLUSTRATION"]} />
              <F label="Label" name="label" hint='For 360° spins include the frame count, e.g. "36 frames"' />
            </div>
            <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600">File</label><input type="file" name="file" accept="image/jpeg,image/png,image/webp,video/mp4,.glb,model/gltf-binary" className="text-[13px]" /></div>
            <F label="…or URL" name="url" hint="Site-relative path or https URL" />
            <F label="Alt text" name="alt" />
            <Check label="Illustrative (not the exact physical piece)" name="illustrative" />
          </ActionForm>
        </Section>
        {can(user.role, "orders.edit") && (
          <Section title="Pre-dispatch inspection media">
            <ActionForm action={addInspectionMedia} submit="Attach" testId="add-inspection">
              <div className="grid gap-3 md:grid-cols-2"><F label="Order number" name="orderNumber" required /><F label="Item SKU" name="sku" required /></div>
              <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600">Photo or video</label><input type="file" name="file" accept="image/jpeg,image/png,image/webp,video/mp4" className="text-[13px]" required /></div>
              <F label="Note" name="note" />
            </ActionForm>
            <ul className="mt-4 space-y-1 text-[12.5px]">{inspection.map((i) => <li key={i.id}>{i.orderItem.order.number} · {i.orderItem.sku} · {i.type} · {fmtDate(i.createdAt)}</li>)}</ul>
          </Section>
        )}
      </div>

      <Section title="Product media" actions={
        <form className="flex gap-2 text-[12px]"><input name="q" defaultValue={q} placeholder="SKU or name" className="input py-1 text-[12px]" /><select name="type" defaultValue={type ?? ""} className="input py-1 text-[12px]"><option value="">All types</option><option>IMAGE</option><option>VIDEO</option><option>MODEL_3D</option><option>VIEW_360</option></select><button className="btn-outline btn-sm">Filter</button></form>
      }>
        <table className="w-full text-[13px]" data-testid="media-table">
          <thead><tr className="text-left text-[11px] uppercase text-graphite-500"><th>Product</th><th>Type</th><th>Label</th><th>Capture</th><th>Status</th><th /></tr></thead>
          <tbody>
            {media.map((m) => (
              <tr key={m.id} className="border-t border-ivory-200">
                <td className="py-2"><Link href={`/product/${m.product.slug}`} className="underline">{m.product.name}</Link> <span className="text-graphite-500">{m.product.sku}</span></td>
                <td>{m.type}</td><td>{m.label ?? "—"}</td><td>{m.captureType ?? "—"}</td>
                <td>{m.illustrative ? "Illustrative" : "Real capture"}</td>
                <td><ActionForm action={toggleIllustrative.bind(null, m.id)} submit={m.illustrative ? "Mark as real" : "Mark illustrative"} submitClass="text-[12px] underline" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {media.length === 120 && <p className="mt-2 text-[12px] text-graphite-500">Showing the first 120; filter to narrow.</p>}
      </Section>
    </div>
  );
}

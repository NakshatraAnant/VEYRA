import Link from "@/components/admin/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { deleteArticle, saveArticle } from "@/app/actions/admin/content";
import { AdminHeader, Section } from "@/components/admin/ui";
import { ActionForm, F } from "@/components/admin/action-form";

export const metadata = { title: "Article" };

export default async function ArticleEditor({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("content.edit");
  const { id } = await params;
  const isNew = id === "new";
  const a = isNew ? null : await prisma.journalArticle.findUnique({ where: { id }, include: { products: { select: { id: true } } } });
  if (!isNew && !a) notFound();
  const [cats, products] = await Promise.all([prisma.journalCategory.findMany({ orderBy: { name: "asc" } }), prisma.product.findMany({ where: { status: "PUBLISHED" }, select: { id: true, name: true, sku: true }, orderBy: { name: "asc" } })]);
  const linked = new Set(a?.products.map((p) => p.id));
  return (
    <div className="max-w-5xl space-y-6">
      <Link href="/admin/content" className="text-[12px] underline">← Content</Link>
      <AdminHeader title={a?.title ?? "New article"} actions={a && <Link href={`/journal/${a.slug}`} target="_blank" className="btn-outline btn-sm">View</Link>} />
      <Section title="Article">
        <ActionForm action={saveArticle.bind(null, a?.id ?? null)} submit="Save article" className="grid gap-3 md:grid-cols-3 md:space-y-0">
          <F label="Title" name="title" required defaultValue={a?.title} className="md:col-span-2" /><F label="Slug" name="slug" required defaultValue={a?.slug} />
          <F label="Excerpt" name="excerpt" required defaultValue={a?.excerpt} className="md:col-span-3" />
          <F label="Category" name="categoryId" as="select" required defaultValue={a?.categoryId} options={cats.map((c) => [c.id, c.name] as [string, string])} />
          <F label="Status" name="status" as="select" defaultValue={a?.status ?? "DRAFT"} options={["DRAFT", "PUBLISHED"]} />
          <F label="Read time (min)" name="readMinutes" type="number" defaultValue={a?.readMinutes ?? 4} />
          <F label="Tags (comma separated)" name="tags" defaultValue={a?.tags.join(", ")} /><F label="Author" name="authorName" defaultValue={a?.authorName ?? "VEYRA Editorial"} /><F label="Author bio" name="authorBio" defaultValue={a?.authorBio} className="md:col-span-2" />
          <F label="Cover image URL" name="coverImage" defaultValue={a?.coverImage} />
          <div className="md:col-span-3"><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600">Or upload cover</label><input type="file" name="coverFile" accept="image/jpeg,image/png,image/webp" className="text-[12px]" /></div>
          <F label="Body (Markdown — sanitised on render)" name="body" as="textarea" rows={18} required defaultValue={a?.body} className="md:col-span-3" />
          <F label="SEO title" name="seoTitle" defaultValue={a?.seoTitle} /><F label="SEO description" name="seoDescription" defaultValue={a?.seoDescription} className="md:col-span-2" />
          <div className="md:col-span-3"><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600" htmlFor="productIds">Related products (Ctrl/Cmd-click to select several)</label><select id="productIds" name="productIds" multiple defaultValue={[...linked]} className="input h-40 text-[13px]">{products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select></div>
        </ActionForm>
      </Section>
      {a && <form action={deleteArticle.bind(null, a.id)}><button className="text-[12px] text-danger underline">Delete article</button></form>}
    </div>
  );
}

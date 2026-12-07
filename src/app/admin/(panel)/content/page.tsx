import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { human } from "@/lib/status";
import { deleteFaq, saveBlock, saveFaq, savePolicy } from "@/app/actions/admin/content";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";
import { ActionForm, Check, F } from "@/components/admin/action-form";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Content" };

export default async function ContentAdmin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireStaff("content.edit");
  const tab = (await searchParams).tab ?? "journal";
  const tabs = [["journal", "Journal"], ["home", "Homepage"], ["faq", "FAQ"], ["policies", "Policies"]];
  return (
    <div className="space-y-6">
      <AdminHeader title="Content" actions={tab === "journal" && <Link href="/admin/content/articles/new" className="btn-primary btn-sm">New article</Link>} />
      <nav className="flex gap-1 border-b border-ivory-300">{tabs.map(([k, l]) => <Link key={k} href={`/admin/content?tab=${k}`} className={`px-4 py-2 text-[13px] ${tab === k ? "border-b-2 border-onyx font-semibold" : "text-graphite-500"}`}>{l}</Link>)}</nav>
      {tab === "journal" && <Journal />}
      {tab === "home" && <Home />}
      {tab === "faq" && <Faqs />}
      {tab === "policies" && <Policies superAdmin={user.role === "SUPER_ADMIN"} />}
    </div>
  );
}

async function Journal() {
  const rows = await prisma.journalArticle.findMany({ orderBy: { updatedAt: "desc" }, include: { category: true } });
  return <div className="overflow-x-auto bg-white"><table className="admin-table"><thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Published</th><th>Updated</th></tr></thead><tbody>{rows.map((a) => <tr key={a.id}><td><Link href={`/admin/content/articles/${a.id}`} className="font-medium underline">{a.title}</Link><div className="text-[11px] text-graphite-500">/journal/{a.slug}</div></td><td>{a.category.name}</td><td><StatusPill tone={a.status === "PUBLISHED" ? "good" : "warn"}>{human(a.status)}</StatusPill></td><td>{fmtDate(a.publishedAt)}</td><td>{fmtDate(a.updatedAt)}</td></tr>)}</tbody></table></div>;
}

async function Home() {
  const blocks = await prisma.contentBlock.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] });
  return <div className="grid gap-4 lg:grid-cols-2">{blocks.map((b) => (
    <Section key={b.id} title={`${human(b.placement)} — ${b.title}`}>
      {b.image && <img src={b.image} alt="" className="mb-3 h-28 w-full object-cover" />}
      <ActionForm action={saveBlock.bind(null, b.id)} submit="Save block" className="grid gap-3 sm:grid-cols-2 sm:space-y-0">
        <F label="Title" name="title" required defaultValue={b.title} /><F label="Subtitle" name="subtitle" defaultValue={b.subtitle} />
        <F label="Body" name="body" as="textarea" rows={2} defaultValue={b.body} className="sm:col-span-2" />
        <F label="Button label" name="ctaLabel" defaultValue={b.ctaLabel} /><F label="Button link" name="ctaHref" defaultValue={b.ctaHref} />
        <F label="Image URL" name="image" defaultValue={b.image} /><div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600">Or upload image</label><input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp" className="text-[12px]" /></div>
        <F label="Order" name="sortOrder" type="number" defaultValue={b.sortOrder} /><div className="flex items-end pb-2"><Check label="Active" name="active" defaultChecked={b.active} /></div>
      </ActionForm>
    </Section>))}</div>;
}

async function Faqs() {
  const faqs = await prisma.faq.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] });
  return <div className="space-y-4">
    <Section title="Add FAQ"><ActionForm action={saveFaq.bind(null, null)} submit="Add" className="grid gap-3 md:grid-cols-3 md:space-y-0"><F label="Category" name="category" defaultValue="General" /><F label="Question" name="question" required className="md:col-span-2" /><F label="Answer" name="answer" as="textarea" rows={3} required className="md:col-span-3" /><F label="Order" name="sortOrder" type="number" defaultValue={0} /><div className="flex items-end pb-2"><Check label="Published" name="published" defaultChecked /></div></ActionForm></Section>
    {faqs.map((f) => <details key={f.id} className="admin-card"><summary className="cursor-pointer text-[14px]"><span className="text-graphite-500">{f.category} ·</span> {f.question} {!f.published && <span className="text-[11px] text-champagne-700">(hidden)</span>}</summary>
      <ActionForm action={saveFaq.bind(null, f.id)} submit="Save" className="mt-4 grid gap-3 md:grid-cols-3 md:space-y-0"><F label="Category" name="category" defaultValue={f.category} /><F label="Question" name="question" required defaultValue={f.question} className="md:col-span-2" /><F label="Answer" name="answer" as="textarea" rows={3} required defaultValue={f.answer} className="md:col-span-3" /><F label="Order" name="sortOrder" type="number" defaultValue={f.sortOrder} /><div className="flex items-end pb-2"><Check label="Published" name="published" defaultChecked={f.published} /></div></ActionForm>
      <form action={deleteFaq.bind(null, f.id)} className="mt-2"><button className="text-[12px] text-danger underline">Delete</button></form>
    </details>)}
  </div>;
}

async function Policies({ superAdmin }: { superAdmin: boolean }) {
  const ps = await prisma.policyPage.findMany({ orderBy: { title: "asc" } });
  return <div className="space-y-4">
    <p className="text-[13px] text-graphite">All policy pages are templates and display a “requires legal review” banner until a Super Admin confirms professional review.</p>
    {ps.map((p) => <details key={p.id} className="admin-card"><summary className="flex cursor-pointer flex-wrap justify-between gap-2 text-[14px]"><span>{p.title} <span className="text-[11px] text-graphite-500">/policies/{p.slug}</span></span><StatusPill tone={p.requiresLegalReview ? "warn" : "good"}>{p.requiresLegalReview ? "Requires legal review" : "Reviewed"}</StatusPill></summary>
      <ActionForm action={savePolicy.bind(null, p.id)} submit="Save policy" className="mt-4">
        <F label="Title" name="title" required defaultValue={p.title} /><F label="Body (Markdown)" name="body" as="textarea" rows={14} required defaultValue={p.body} />
        <Check label="Requires legal review (shows banner)" name="requiresLegalReview" defaultChecked={p.requiresLegalReview} />
        {superAdmin && <F label='To clear the flag, type "REVIEWED BY COUNSEL"' name="legalConfirm" />}
      </ActionForm>
    </details>)}
  </div>;
}

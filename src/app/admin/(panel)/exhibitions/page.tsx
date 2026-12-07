import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { addExhibitionItem, saveExhibition, saveStory } from "@/app/actions/admin/experience";
import { ActionForm, AdminFlash, Check, F } from "@/components/admin/action-form";
import { AdminHeader, Section } from "@/components/admin/ui";

export const metadata = { title: "Exhibitions & stories" };

type X = { title: string; subtitle: string | null; intro: string; theme: string; published: boolean; isDemo: boolean };
function ExhibitionForm({ action, x }: { action: Parameters<typeof ActionForm>[0]["action"]; x?: X }) {
  return (
    <ActionForm action={action} className="mt-3">
      <div className="grid gap-3 md:grid-cols-3">
        <F label="Title" name="title" defaultValue={x?.title} required />
        <F label="Subtitle" name="subtitle" defaultValue={x?.subtitle} />
        <F label="Theme" name="theme" as="select" defaultValue={x?.theme ?? "GALLERY"} options={["GALLERY", "UNIVERSE", "ATELIER"]} />
      </div>
      <F label="Introduction" name="intro" as="textarea" rows={3} defaultValue={x?.intro} required />
      <div className="flex gap-6"><Check label="Published" name="published" defaultChecked={x?.published} /><Check label="Demonstration content" name="isDemo" defaultChecked={x?.isDemo} /></div>
    </ActionForm>
  );
}

export default async function ExhibitionsAdmin() {
  await requireStaff("experience.edit");
  const [exhibitions, stories] = await Promise.all([
    prisma.exhibition.findMany({ orderBy: { createdAt: "desc" }, include: { items: { orderBy: { sortOrder: "asc" }, include: { product: { select: { sku: true } } } } } }),
    prisma.customerStory.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminFlash />
      <AdminHeader title="Exhibitions & stories" sub="Curated digital exhibitions of catalogue pieces, and client stories that are published only with recorded consent." />
      <Section title="New exhibition"><ExhibitionForm action={saveExhibition.bind(null, null)} /></Section>
      {exhibitions.map((x) => (
        <Section key={x.id} title={`${x.title}${x.isDemo ? " [DEMO]" : ""}${x.published ? "" : " (draft)"}`} actions={x.published ? <Link href={`/exhibitions/${x.slug}`} className="text-[12px] underline">View</Link> : undefined}>
          <details className="text-[13px]"><summary className="cursor-pointer">Edit</summary><ExhibitionForm action={saveExhibition.bind(null, x.id)} x={x} /></details>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-[13px]">{x.items.map((i) => <li key={i.id}>{i.title} {i.product ? `(${i.product.sku})` : ""}</li>)}</ol>
          <ActionForm action={addExhibitionItem.bind(null, x.id)} submit="Add piece" submitClass="btn-outline btn-sm" className="mt-3 grid gap-3 md:grid-cols-3">
            <F label="SKU" name="sku" required />
            <F label="Title (optional)" name="title" />
            <F label="Curator's note" name="body" />
          </ActionForm>
        </Section>
      ))}

      <Section title="Client stories">
        <p className="mb-3 text-[12px] text-graphite-500">No stories are seeded. Only add a story a real client has told you, credited as they agreed, and publish it once their written consent is on file.</p>
        <div className="space-y-3">
          {stories.map((s) => (
            <details key={s.id} className="border border-ivory-200 p-3 text-[13px]">
              <summary className="cursor-pointer"><strong>{s.title}</strong> · {s.customerName} · {s.published ? "published" : "draft"} · consent {s.consentRecorded ? "recorded" : "missing"}</summary>
              <StoryForm action={saveStory.bind(null, s.id)} s={s} />
            </details>
          ))}
          <details className="border border-dashed border-ivory-300 p-3 text-[13px]"><summary className="cursor-pointer font-semibold">New story</summary><StoryForm action={saveStory.bind(null, null)} /></details>
        </div>
      </Section>
    </div>
  );
}

function StoryForm({ action, s }: { action: Parameters<typeof ActionForm>[0]["action"]; s?: { title: string; body: string; customerName: string; consentRecorded: boolean; published: boolean } }) {
  return (
    <ActionForm action={action} className="mt-3" testId={s ? undefined : "story-new"}>
      <div className="grid gap-3 md:grid-cols-2"><F label="Title" name="title" defaultValue={s?.title} required /><F label="Credited as" name="customerName" defaultValue={s?.customerName} required /></div>
      <F label="Story" name="body" as="textarea" rows={4} defaultValue={s?.body} required />
      <div className="flex gap-6"><Check label="Written consent recorded" name="consentRecorded" defaultChecked={s?.consentRecorded} /><Check label="Published" name="published" defaultChecked={s?.published} /></div>
    </ActionForm>
  );
}

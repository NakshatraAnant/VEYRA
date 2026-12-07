import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { EmptyState } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Client stories", alternates: { canonical: "/stories" } };
export const dynamic = "force-dynamic";

/** Only stories with recorded client consent are ever shown; none are invented or seeded. */
export default async function Stories() {
  const stories = await prisma.customerStory.findMany({ where: { published: true, consentRecorded: true }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHero eyebrow="Community" title="Client stories" intro="Pieces and the moments they mark, shared by clients who chose to tell them." crumbs={[{ label: "Home", href: "/" }, { label: "Client stories" }]} />
      <section className="container-luxe py-16" data-testid="stories">
        {stories.length ? (
          <div className="grid gap-6 md:grid-cols-2">
            {stories.map((s) => (
              <article key={s.id} className="border border-stone p-8">
                <h2 className="font-serif text-3xl">{s.title}</h2>
                <p className="mt-4 whitespace-pre-wrap leading-relaxed text-charcoal/80">{s.body}</p>
                <p className="mt-6 text-[12px] uppercase tracking-[0.16em] text-charcoal/50">— {s.customerName}</p>
              </article>
            ))}
          </div>
        ) : <EmptyState title="No stories published yet" body="We publish a client's story only with their written consent. The first will appear here." />}
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "FAQ", description: "Answers to common questions about orders, products, bespoke, shipping and returns.", alternates: { canonical: "/faq" } };

export default async function Faq() {
  const faqs = await prisma.faq.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" } });
  const groups = [...new Set(faqs.map((f) => f.category))];
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHero eyebrow="Client Care" title="Frequently asked questions" crumbs={[{ label: "Home", href: "/" }, { label: "FAQ" }]} />
      <section className="container-luxe max-w-3xl py-16">
        {groups.map((g) => (
          <div key={g} className="mb-12">
            <h2 className="font-serif text-3xl">{g}</h2>
            <div className="mt-4 divide-y divide-ivory-200 border-y border-ivory-200">
              {faqs.filter((f) => f.category === g).map((f) => <details key={f.id} className="group py-5"><summary className="flex cursor-pointer list-none justify-between gap-4 text-[16px] font-medium">{f.question}<span className="text-champagne-700 group-open:rotate-45 transition-transform">+</span></summary><p className="mt-3 text-[15px] leading-relaxed text-graphite">{f.answer}</p></details>)}
            </div>
          </div>
        ))}
        <div id="sizing" className="border border-ivory-200 bg-white p-6"><h2 className="font-serif text-2xl">Ring sizing</h2><p className="mt-2 text-[14px] text-graphite">Sizes shown are US ring sizes (an Indian size conversion chart will be added before launch). If you are unsure, book a consultation and we will help you determine your size; resizing is possible for many (not all) designs.</p></div>
      </section>
    </>
  );
}

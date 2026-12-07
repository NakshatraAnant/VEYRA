import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/page-hero";
import { Eyebrow } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Our Standards", description: "VEYRA Verified, VEYRA Passport and our disclosure principles.", alternates: { canonical: "/standards" } };

export default function Standards() {
  const pairs: [string, string, string][] = [
    ["Natural", "Laboratory-grown", "Always stated explicitly. Never blended or described ambiguously."],
    ["Treated", "Untreated", "Known treatments are disclosed with their basis; 'untreated' is claimed only with supporting evidence."],
    ["Seller description", "Independent report", "We distinguish what a supplier tells us from what an independent laboratory reports."],
    ["Estimated origin", "Verified origin", "Origin is shown only with its basis and never presented as certain."],
    ["Internal inspection", "Independent certification", "VEYRA Verified checks are internal — not a substitute for laboratory certification."],
  ];
  return (
    <>
      <PageHero eyebrow="Our Standards" title="Disclosure first" crumbs={[{ label: "Home", href: "/" }, { label: "Standards" }]} intro="Clear, evidence-based information on every piece — so you can choose with confidence." image="/media/categories/loose-diamonds.svg" />
      <section className="container-luxe py-20">
        <div className="divide-y divide-ivory-200 border-y border-ivory-200">
          {pairs.map(([a, b, d]) => <div key={a} className="grid gap-4 py-6 md:grid-cols-12"><p className="font-serif text-2xl md:col-span-4">{a} <span className="text-champagne-700">vs</span> {b}</p><p className="text-[15px] text-graphite md:col-span-8">{d}</p></div>)}
        </div>
      </section>
      <section className="bg-ivory-100" id="verified">
        <div className="container-luxe grid gap-14 py-20 md:grid-cols-2">
          <div><Eyebrow>VEYRA Verified</Eyebrow><h2 className="display mt-4 text-5xl">Recorded, not assumed.</h2><p className="mt-5 text-[15px] leading-relaxed text-graphite">For each product we record six internal checks: inspection, documentation, treatment disclosure, specification review, image review and certificate review. A check is shown as recorded only when our team has logged it. Pending checks are shown as pending.</p></div>
          <div id="passport"><Eyebrow>VEYRA Passport</Eyebrow><h2 className="display mt-4 text-5xl">A record for each piece.</h2><p className="mt-5 text-[15px] leading-relaxed text-graphite">Every product has a unique ID and a digital record of its specifications, documents, treatment information, purchase and service history. Future capabilities may include ownership transfer and authenticated resale. The Passport is a VEYRA record — it is not blockchain-based and is not independent authentication.</p></div>
        </div>
      </section>
      <section className="container-luxe py-14"><Link href="/policies/product-disclosure" className="btn-outline">Read the Product Disclosure Policy</Link></section>
    </>
  );
}

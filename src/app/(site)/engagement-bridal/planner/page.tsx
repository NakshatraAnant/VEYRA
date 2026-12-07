import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/page-hero";
import { WeddingPlanner } from "@/components/discovery/wedding-planner";

export const metadata: Metadata = { title: "Wedding jewellery planner", alternates: { canonical: "/engagement-bridal/planner" } };

export default function Planner() {
  return (
    <>
      <PageHero eyebrow="Engagement & Bridal" title="Wedding jewellery planner" intro="Work back from your date. Made-to-order and bespoke pieces need time; this planner shows when to start each step. It is saved on this device." crumbs={[{ label: "Home", href: "/" }, { label: "Engagement & Bridal", href: "/engagement-bridal" }, { label: "Planner" }]} />
      <section className="container-luxe py-14"><WeddingPlanner /><p className="mt-10 text-[14px]"><Link href="/concierge/appointment?purpose=Bridal%20consultation" className="btn-primary">Book a bridal consultation</Link></p></section>
    </>
  );
}

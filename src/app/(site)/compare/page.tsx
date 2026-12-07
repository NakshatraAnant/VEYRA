import type { Metadata } from "next";
import { CompareTable } from "@/components/discovery/compare";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Compare", robots: { index: false } };

export default function ComparePage() {
  return (
    <>
      <PageHero eyebrow="Compare" title="Side by side" intro="Up to four pieces, with their disclosed specifications. Your selection is kept on this device only." crumbs={[{ label: "Home", href: "/" }, { label: "Compare" }]} />
      <section className="container-luxe py-14"><CompareTable /></section>
    </>
  );
}

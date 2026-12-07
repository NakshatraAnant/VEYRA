import type { Metadata } from "next";
import { GiftFinder } from "@/components/discovery/gift-finder";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Gift finder", alternates: { canonical: "/gifts" } };

export default function Gifts() {
  return (
    <>
      <PageHero eyebrow="Gifting" title="The considered gift" intro="Four questions, transparent rules, and only pieces from our catalogue. Every gift can be sent with a handwritten card and VEYRA packaging." crumbs={[{ label: "Home", href: "/" }, { label: "Gift finder" }]} />
      <section className="container-luxe py-14"><GiftFinder /></section>
    </>
  );
}

import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { GEM_SCIENCE } from "@/lib/gem-science";
import { IdentifyGame } from "@/components/academy/identify";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Identify the Gemstone | VEYRA Academy", alternates: { canonical: "/academy/identify" } };
export const dynamic = "force-dynamic";

export default async function Identify() {
  const user = await getCurrentUser();
  return (
    <>
      <PageHero eyebrow="VEYRA Academy" title="Identify the Gemstone" intro="Read the properties, then choose the gemstone they describe — the way a gemmologist narrows down a stone. Take as long as you like." crumbs={[{ label: "Home", href: "/" }, { label: "Academy", href: "/academy" }, { label: "Identify" }]} />
      <section className="container-luxe py-16"><IdentifyGame gems={GEM_SCIENCE} signedIn={!!user} /></section>
    </>
  );
}

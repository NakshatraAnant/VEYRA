import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "VEYRA Private Client", description: "Discover, Privé and Maison — how VEYRA membership works.", alternates: { canonical: "/private-client" } };
export const dynamic = "force-dynamic";

export default async function PrivateClient() {
  const tiers = await prisma.membershipTier.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHero eyebrow="VEYRA Private Client" title="Recognition, not points" intro="Membership reflects what you learn, design and collect with us. The criteria are published here, tiers never expire automatically, and nothing is ever discounted with a countdown." crumbs={[{ label: "Home", href: "/" }, { label: "Private Client" }]} />
      <section className="container-luxe grid gap-4 py-16 md:grid-cols-3">
        {tiers.map((t, i) => (
          <div key={t.code} className={`${["world-gallery", "surface-stone", "world-universe"][i] ?? "surface-stone"} flex flex-col p-8`} data-testid="tier-card">
            <h2 className="font-serif text-4xl">{t.name}</h2>
            <p className="mt-2 text-[14px] opacity-75">{t.tagline}</p>
            <p className="mt-6 text-[11px] uppercase tracking-[0.18em] opacity-60">How to qualify</p>
            <p className="mt-1 text-[14px]">{t.invitationOnly ? "By invitation from the house." : t.minSpend == null && t.minXp == null ? "Automatic for every account." : [t.minSpend != null && `${formatMoney(t.minSpend, "INR")} in delivered purchases`, t.minXp != null && `${t.minXp} experience from the Academy, Universe and Atelier`].filter(Boolean).join(", or ")}</p>
            <ul className="mt-6 space-y-2 text-[14px]">{t.benefits.map((b) => <li key={b}>— {b}</li>)}</ul>
          </div>
        ))}
      </section>
      <section className="container-luxe max-w-3xl pb-20 prose-luxe">
        <h2>Our principles</h2>
        <ul>
          <li>Experience is earned only from real activity — completing a lesson, discovering a gemstone, saving a design. Repeating an action never earns twice.</li>
          <li>Purchase-based recognition counts only delivered orders, never pending or demonstration orders.</li>
          <li>No leaderboards, no expiring points, no spin-to-win and no artificial urgency.</li>
          <li>Saving or discovering a gemstone builds a digital collection; it never implies ownership.</li>
        </ul>
        <p><Link href="/account/life">Open your VEYRA Life</Link></p>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PageHero } from "@/components/site/page-hero";
import { StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "VEYRA Passport", robots: { index: false } };

export default async function Passport({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  const p = await prisma.product.findFirst({ where: { sku, status: { not: "DRAFT" } }, include: { gemstones: true, diamond: true, documents: true, verification: true, serviceRecords: { orderBy: { performedAt: "asc" }, include: { orderItem: { include: { order: { select: { userId: true } } } } } } } });
  if (!p) notFound();
  const user = await getCurrentUser();
  // Purchase/service history is private to the owner of that purchase
  const history = p.serviceRecords.filter((r) => r.userId && user && r.userId === user.id);
  return (
    <>
      <PageHero eyebrow="VEYRA Passport" title={p.name} intro={<>Product ID <strong>{p.sku}</strong> · digital product record</>} crumbs={[{ label: "Home", href: "/" }, { label: "Passport" }]} />
      <section className="container-luxe grid gap-12 py-14 lg:grid-cols-3">
        <div><h2 className="font-serif text-2xl">Specification</h2><ul className="mt-4 space-y-2 text-[14px]">{p.metalType && <li>{p.metalPurity} {p.metalColour} {p.metalType}</li>}{p.gemstones.map((g) => <li key={g.id}>{g.variety}{g.caratWeight ? ` · ${Number(g.caratWeight)} ct` : ""} · treatment: {g.treatment ?? "not assessed"}</li>)}{p.diamond && <li>{p.diamond.origin === "NATURAL" ? "Natural" : "Laboratory-grown"} diamond · {Number(p.diamond.caratWeight)} ct</li>}</ul></div>
        <div><h2 className="font-serif text-2xl">Documents</h2><ul className="mt-4 space-y-2 text-[14px]">{p.documents.map((d) => <li key={d.id}>{d.title} — {d.isIndependent ? `independent (${d.issuer})` : "VEYRA document"}</li>)}</ul><p className="mt-4 text-[13px]"><StatusPill tone="warn">Verified checks: {[p.verification?.inspection, p.verification?.documentation, p.verification?.treatmentDisclosure, p.verification?.specificationReview, p.verification?.imageReview, p.verification?.certificateReview].filter((s) => s === "PASSED").length}/6 recorded</StatusPill></p></div>
        <div><h2 className="font-serif text-2xl">Your history</h2>{user ? (history.length ? <ul className="mt-4 space-y-2 text-[14px]">{history.map((h) => <li key={h.id}>{h.performedAt.toLocaleDateString("en-IN")} — {h.type}: {h.description}</li>)}</ul> : <p className="mt-4 text-[14px] text-graphite-500">No purchase or service records for your account.</p>) : <p className="mt-4 text-[14px] text-graphite-500"><Link href={`/account/login?next=/passport/${p.sku}`} className="underline">Sign in</Link> to see purchase and service history for pieces you own.</p>}</div>
      </section>
      <section className="container-luxe pb-16"><p className="max-w-2xl text-[12px] text-graphite-500">The VEYRA Passport is an internal digital record maintained by VEYRA. It is not blockchain-based and does not constitute independent authentication. Ownership transfer and authenticated resale are planned future capabilities and are not yet available.</p></section>
    </>
  );
}

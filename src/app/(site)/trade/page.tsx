import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PageHero, Steps } from "@/components/site/page-hero";
import { TradeForm } from "@/components/forms/enquiry-forms";
import { SectionHeading, StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "VEYRA Trade", description: "Gemstone sourcing, matched pairs, manufacturing and wholesale for jewellers, designers and trade buyers.", alternates: { canonical: "/trade" } };

export default async function Trade() {
  const user = await getCurrentUser();
  const [account, application] = user ? await Promise.all([prisma.tradeAccount.findUnique({ where: { userId: user.id } }), prisma.tradeApplication.findFirst({ where: { OR: [{ userId: user.id }, { email: user.email }] }, orderBy: { createdAt: "desc" } })]) : [null, null];
  return (
    <>
      <PageHero eyebrow="VEYRA Trade" title="For the trade" image="/media/home/trade.svg" crumbs={[{ label: "Home", href: "/" }, { label: "VEYRA Trade" }]} intro="A dedicated service for jewellers, designers, manufacturers and wholesale buyers: bulk sourcing, matched pairs and sets, calibrated parcels, manufacturing and wholesale jewellery." />
      <section className="container-luxe py-20">
        <SectionHeading eyebrow="Services" title="What we offer the trade" />
        <div className="grid gap-6 md:grid-cols-4">
          {[["Bulk gemstone sourcing", "Parcels to specification, with consistent colour and calibration."], ["Matched pairs & sets", "Earring pairs and suites matched for colour, size and cut."], ["Manufacturing", "Casting, setting and finishing to your designs."], ["Wholesale", "Selected VEYRA designs for retail partners."]].map(([t, d]) => <div key={t} className="border border-ivory-200 bg-white p-6"><h3 className="font-serif text-2xl">{t}</h3><p className="mt-2 text-[14px] text-graphite-500">{d}</p></div>)}
        </div>
        <div className="mt-14"><Steps steps={[["Apply", "Share your business details and requirements."], ["Verification", "We review your application and may request documents."], ["Account", "Approved accounts receive trade status and customer-specific pricing where agreed."], ["Quotations", "Submit requirements and receive quotations through your account."]]} /></div>
      </section>
      <section className="bg-ivory-100" id="apply">
        <div className="container-luxe grid gap-14 py-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Trade account" title={account ? "Your trade account" : "Apply for a trade account"} />
            {account && <div className="space-y-3 text-[14px]"><StatusPill tone="good">{account.status} · {account.tier}</StatusPill><p>Submit requirements and view quotations from your account.</p><Link href="/account/trade" className="btn-primary">Open trade dashboard</Link></div>}
            {!account && application && <div className="space-y-2 text-[14px]"><p>Latest application <strong>{application.ref}</strong></p><StatusPill tone={application.status === "REJECTED" ? "bad" : "warn"}>Verification status: {application.status.replace("_", " ")}</StatusPill></div>}
          </div>
          <div className="lg:col-span-8">{account ? null : <TradeForm user={user ? { name: user.name, email: user.email, phone: user.phone } : null} />}</div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { PageHero } from "@/components/site/page-hero";
import { ConciergeForm } from "@/components/forms/enquiry-forms";
import { CalendarIcon, ChatIcon, GemIcon, ShieldIcon } from "@/components/site/icons";

export const metadata: Metadata = { title: "VEYRA Concierge", description: "Personal advice on gemstones, jewellery, gifting, bespoke commissions and private client services.", alternates: { canonical: "/concierge" } };

export default async function Concierge({ searchParams }: { searchParams: Promise<{ type?: string; product?: string }> }) {
  const [user, sp, contact] = await Promise.all([getCurrentUser(), searchParams, getSetting("contact")]);
  const product = sp.product ? await prisma.product.findFirst({ where: { id: sp.product, status: "PUBLISHED" }, select: { id: true, name: true } }) : null;
  return (
    <>
      <PageHero eyebrow="VEYRA Concierge" title="At your service" crumbs={[{ label: "Home", href: "/" }, { label: "Concierge" }]} intro="Advice on stones and settings, sizing, gifting, bespoke commissions, sourcing and private viewings — by message, call or appointment." image="/media/home/bridal.svg" />
      <section className="container-luxe grid gap-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
        {[[CalendarIcon, "Book a consultation", "Virtual, phone or in person.", "/concierge/appointment"], [GemIcon, "Gemstone sourcing", "Find a specific stone.", "/sourcing"], [ShieldIcon, "Bespoke assistance", "Begin a commission.", "/bespoke"], [ChatIcon, "Private client", "High jewellery & international.", "/concierge?type=PRIVATE_CLIENT"]].map(([I, t, d, h]) => { const Icon = I as () => React.ReactElement; return <Link key={t as string} href={h as string} className="group border border-ivory-200 bg-white p-6 hover:border-onyx"><span className="text-champagne-700"><Icon /></span><h2 className="mt-4 font-serif text-2xl group-hover:text-champagne-700">{t as string}</h2><p className="mt-1 text-[14px] text-graphite-500">{d as string}</p></Link>; })}
      </section>
      <section className="bg-ivory-100">
        <div className="container-luxe grid gap-14 py-20 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <h2 className="font-serif text-4xl">Send an enquiry</h2>
            <dl className="space-y-4 text-[14px]">
              <div><dt className="label">Email</dt><dd><a href={`mailto:${contact.email}`} className="underline">{contact.email}</a></dd></div>
              <div><dt className="label">Phone</dt><dd>{contact.phone}</dd></div>
              <div><dt className="label">WhatsApp</dt><dd>{contact.whatsapp ? <a className="underline" href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">Message us</a> : <span className="text-graphite-500">Integration pending configuration — please use the form.</span>}</dd></div>
              <div><dt className="label">Hours</dt><dd>{contact.hours}</dd></div>
            </dl>
          </div>
          <div className="lg:col-span-8"><ConciergeForm user={user ? { name: user.name, email: user.email, phone: user.phone } : null} defaults={{ type: sp.type, productId: product?.id, productName: product?.name }} /></div>
        </div>
      </section>
    </>
  );
}

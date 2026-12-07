import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { PageHero } from "@/components/site/page-hero";
import { ConciergeForm } from "@/components/forms/enquiry-forms";

export const metadata: Metadata = { title: "Contact", description: "Contact VEYRA Concierge.", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const [user, c] = await Promise.all([getCurrentUser(), getSetting("contact")]);
  return (
    <>
      <PageHero eyebrow="Contact" title="We would be glad to hear from you" crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <section className="container-luxe grid gap-14 py-16 lg:grid-cols-12">
        <dl className="space-y-6 text-[15px] lg:col-span-4">
          <div><dt className="label">Email</dt><dd><a className="underline" href={`mailto:${c.email}`}>{c.email}</a></dd></div>
          <div><dt className="label">Phone</dt><dd>{c.phone}</dd></div>
          <div><dt className="label">Studio</dt><dd>{c.address}</dd></div>
          <div><dt className="label">Hours</dt><dd>{c.hours}</dd></div>
          <div><dt className="label">Grievance Officer</dt><dd>{c.grievanceOfficer}</dd></div>
        </dl>
        <div className="lg:col-span-8"><ConciergeForm user={user ? { name: user.name, email: user.email, phone: user.phone } : null} /></div>
      </section>
    </>
  );
}

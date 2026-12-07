import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { PageHero } from "@/components/site/page-hero";
import { AppointmentForm } from "@/components/forms/enquiry-forms";

export const metadata: Metadata = { title: "Book a Consultation", description: "Request a virtual, phone or in-person consultation with VEYRA.", alternates: { canonical: "/concierge/appointment" } };

export default async function Appointment({ searchParams }: { searchParams: Promise<{ purpose?: string }> }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  return (
    <>
      <PageHero eyebrow="VEYRA Concierge" title="Book a consultation" crumbs={[{ label: "Home", href: "/" }, { label: "Concierge", href: "/concierge" }, { label: "Consultation" }]} intro="Choose a format and a preferred time. A member of our team will confirm with you personally." />
      <section className="container-luxe max-w-3xl py-16"><AppointmentForm user={user ? { name: user.name, email: user.email, phone: user.phone } : null} purpose={sp.purpose?.slice(0, 100)} /></section>
    </>
  );
}

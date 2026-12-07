import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PageHero } from "@/components/site/page-hero";
import { EmptyState } from "@/components/ui/primitives";
import { ActionButton } from "@/components/life/action-button";
import { cancelRegistration, registerForEvent } from "@/app/actions/experience";

export const metadata: Metadata = { title: "House events", alternates: { canonical: "/events" } };
export const dynamic = "force-dynamic";

export default async function Events() {
  const user = await getCurrentUser();
  const events = await prisma.houseEvent.findMany({ where: { published: true, startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, include: { registrations: user ? { where: { userId: user.id } } : false, _count: { select: { registrations: { where: { status: "REGISTERED" } } } } } });
  return (
    <>
      <PageHero eyebrow="VEYRA Life" title="Live sessions, previews & viewings" intro="Masterclasses, collection previews and private viewings. Some are open to everyone, some to Privé and Maison members, and some by invitation." crumbs={[{ label: "Home", href: "/" }, { label: "Events" }]} />
      <section className="container-luxe py-16">
        {events.length === 0 ? <EmptyState title="No events are scheduled" body="New sessions are announced to members first." /> : (
          <ul className="divide-y divide-stone border-y border-stone">
            {events.map((e) => {
              const reg = e.registrations?.[0];
              const registered = reg?.status === "REGISTERED";
              return (
                <li key={e.id} className="grid gap-4 py-8 md:grid-cols-[180px_1fr_auto] md:items-center" data-testid="event-row">
                  <p className="font-serif text-2xl">{e.startsAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-graphite-500">{e.kind.replace(/_/g, " ").toLowerCase()} · {e.location ?? "TBC"}{e.minTier && ` · ${e.minTier === "PRIVE" ? "Privé" : e.minTier === "MAISON" ? "Maison" : "Discover"} and above`}{e.inviteOnly && " · by invitation"}</p>
                    <h2 className="mt-1 font-serif text-2xl">{e.title}</h2>
                    <p className="mt-1 text-[14px] text-graphite-500">{e.summary}</p>
                    {e.capacity && <p className="mt-1 text-[12px] text-graphite-300">{Math.max(0, e.capacity - e._count.registrations)} of {e.capacity} places available</p>}
                  </div>
                  {!user ? <Link href="/account/login?next=/events" className="btn-outline">Sign in to register</Link> : registered ? <ActionButton action={cancelRegistration.bind(null, e.id)} done="Registration cancelled">Cancel registration</ActionButton> : <ActionButton className="btn-primary" action={registerForEvent.bind(null, e.id)} done="You are registered" testId="event-register">Register</ActionButton>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

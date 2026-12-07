import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { markAttended, saveEvent } from "@/app/actions/admin/experience";
import { ActionForm, AdminFlash, Check, F } from "@/components/admin/action-form";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Events" };

const KINDS = ["LIVE_SESSION", "PRIVATE_VIEWING", "EXHIBITION", "COLLECTION_PREVIEW", "MASTERCLASS"];
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

type E = { title: string; kind: string; summary: string; description: string; startsAt: Date; location: string | null; capacity: number | null; minTier: string | null; inviteOnly: boolean; published: boolean };
function EventForm({ action, e }: { action: Parameters<typeof ActionForm>[0]["action"]; e?: E }) {
  return (
    <ActionForm action={action} className="mt-3">
      <div className="grid gap-3 md:grid-cols-3">
        <F label="Title" name="title" defaultValue={e?.title} required />
        <F label="Kind" name="kind" as="select" defaultValue={e?.kind ?? "LIVE_SESSION"} options={KINDS} />
        <F label="Starts" name="startsAt" type="datetime-local" defaultValue={e ? local(e.startsAt) : undefined} required />
        <F label="Location" name="location" defaultValue={e?.location} placeholder="Online" />
        <F label="Capacity" name="capacity" type="number" defaultValue={e?.capacity} />
        <F label="Minimum tier" name="minTier" as="select" defaultValue={e?.minTier ?? ""} options={[["", "Anyone"], ["DISCOVER", "Discover"], ["PRIVE", "Privé"], ["MAISON", "Maison"]]} />
      </div>
      <F label="Summary" name="summary" defaultValue={e?.summary} />
      <F label="Description" name="description" defaultValue={e?.description} as="textarea" rows={3} />
      <div className="flex gap-6"><Check label="Invitation only" name="inviteOnly" defaultChecked={e?.inviteOnly} /><Check label="Published" name="published" defaultChecked={e?.published} /></div>
    </ActionForm>
  );
}

export default async function EventsAdmin() {
  await requireStaff("members.manage");
  const events = await prisma.houseEvent.findMany({ orderBy: { startsAt: "desc" }, include: { registrations: { orderBy: { createdAt: "asc" }, include: { user: { select: { name: true, email: true } } } } } });
  return (
    <div className="space-y-6">
      <AdminFlash />
      <AdminHeader title="Events" sub="Live sessions, viewings and previews. Experience for attendance is awarded only when staff mark a registration as attended." />
      <Section title="New event"><EventForm action={saveEvent.bind(null, null)} /></Section>
      {events.map((e) => {
        const active = e.registrations.filter((r) => r.status !== "CANCELLED");
        return (
          <Section key={e.id} title={`${e.title}${e.published ? "" : " (draft)"}`}>
            <p className="text-[12px] text-graphite-500">{fmtDate(e.startsAt, true)} · {e.location ?? "Online"} · {active.length}{e.capacity ? ` / ${e.capacity}` : ""} registered</p>
            <details className="mt-2 text-[13px]"><summary className="cursor-pointer">Edit</summary><EventForm action={saveEvent.bind(null, e.id)} e={e} /></details>
            <ul className="mt-3 space-y-2 text-[13px]" data-testid="event-registrations">
              {e.registrations.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-ivory-200 pt-2">
                  <span>{r.user.name} · {r.user.email} · {r.status}</span>
                  {r.status === "REGISTERED" && <ActionForm action={markAttended.bind(null, r.id)} submit="Mark attended" submitClass="btn-outline btn-sm" />}
                </li>
              ))}
              {!e.registrations.length && <li className="text-graphite-500">No registrations.</li>}
            </ul>
          </Section>
        );
      })}
    </div>
  );
}

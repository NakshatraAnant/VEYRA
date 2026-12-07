import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { assignTier, runRetention, saveTier, sendInvitation } from "@/app/actions/admin/experience";
import { ActionForm, AdminFlash, Check, F } from "@/components/admin/action-form";
import { AdminHeader, Section, Stat, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Members & invitations" };

export default async function MembersAdmin() {
  await requireStaff("members.manage");
  const [tiers, members, referrals, invitations, events, consent, profiles] = await Promise.all([
    prisma.membershipTier.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { members: true } } } }),
    prisma.membership.findMany({ orderBy: { updatedAt: "desc" }, take: 100, include: { user: { select: { name: true, email: true } }, tier: { select: { name: true } } } }),
    prisma.referral.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { code: { include: { user: { select: { name: true, email: true } } } } } }),
    prisma.invitation.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { user: { select: { name: true, email: true } } } }),
    prisma.houseEvent.findMany({ where: { startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, select: { id: true, title: true } }),
    prisma.customerProfile.groupBy({ by: ["marketingConsent", "analyticsConsent"], _count: true }),
    prisma.customerProfile.count({ where: { preferences: { not: undefined } } }),
  ]);
  const marketing = consent.filter((c) => c.marketingConsent).reduce((n, c) => n + c._count, 0);
  const analytics = consent.filter((c) => c.analyticsConsent).reduce((n, c) => n + c._count, 0);
  return (
    <div className="space-y-6">
      <AdminFlash />
      <AdminHeader title="Members & invitations" sub="Tiers are earned against published criteria or assigned by invitation. Automatic evaluation never downgrades a member." actions={<ActionForm action={runRetention} submit="Run retention jobs" submitClass="btn-outline btn-sm" testId="run-retention" />} />
      <div className="grid gap-3 sm:grid-cols-4">
        {tiers.map((t) => <Stat key={t.code} label={t.name} value={t._count.members} />)}
        <Stat label="Marketing / analytics consent" value={`${marketing} / ${analytics}`} note={`${profiles} profiles`} />
      </div>

      <Section title="Tiers">
        <div className="grid gap-3 md:grid-cols-3">
          {tiers.map((t) => (
            <ActionForm key={t.code} action={saveTier.bind(null, t.code)} className="border border-ivory-200 p-3">
              <p className="text-[12px] text-graphite-500">{t.code}</p>
              <F label="Name" name="name" defaultValue={t.name} />
              <F label="Tagline" name="tagline" defaultValue={t.tagline} />
              <F label="Benefits (one per line)" name="benefits" as="textarea" rows={4} defaultValue={t.benefits.join("\n")} />
              <div className="grid grid-cols-2 gap-3"><F label="Min spend (INR)" name="minSpend" type="number" defaultValue={t.minSpend?.toString()} /><F label="Min XP" name="minXp" type="number" defaultValue={t.minXp} /></div>
              <Check label="Invitation only" name="invitationOnly" defaultChecked={t.invitationOnly} />
            </ActionForm>
          ))}
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Assign a tier">
          <ActionForm action={assignTier} submit="Assign" testId="assign-tier">
            <F label="Client email" name="email" type="email" required />
            <F label="Tier" name="tierCode" as="select" options={tiers.map((t) => [t.code, t.name] as [string, string])} />
            <F label="Private advisor" name="advisorName" hint="Shown to Maison members" />
          </ActionForm>
        </Section>
        <Section title="Send an invitation">
          <ActionForm action={sendInvitation} submit="Send" testId="send-invitation">
            <F label="Client email" name="email" type="email" required />
            <F label="Title" name="title" required />
            <F label="Message" name="message" as="textarea" rows={3} required />
            <F label="Event (optional)" name="eventId" as="select" options={[["", "—"], ...events.map((e) => [e.id, e.title] as [string, string])]} />
          </ActionForm>
        </Section>
      </div>

      <Section title="Members">
        <table className="w-full text-[13px]" data-testid="member-table">
          <thead><tr className="text-left text-[11px] uppercase text-graphite-500"><th>Client</th><th>Tier</th><th>Source</th><th>Advisor</th><th>Since</th></tr></thead>
          <tbody>{members.map((m) => <tr key={m.id} className="border-t border-ivory-200"><td className="py-2">{m.user.name}<br /><span className="text-graphite-500">{m.user.email}</span></td><td>{m.tier.name}</td><td>{m.source}</td><td>{m.advisorName ?? "—"}</td><td>{fmtDate(m.since)}</td></tr>)}</tbody>
        </table>
        {!members.length && <p className="text-[13px] text-graphite-500">No members yet.</p>}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Referrals">
          <ul className="space-y-2 text-[13px]">{referrals.map((r) => <li key={r.id}>{r.code.user.name} ({r.code.code}) · {r.status} · {fmtDate(r.createdAt)}</li>)}</ul>
          {!referrals.length && <p className="text-[13px] text-graphite-500">No referrals yet. Referral rewards are recognition only; no cash or discounts are issued.</p>}
        </Section>
        <Section title="Recent invitations">
          <ul className="space-y-2 text-[13px]">{invitations.map((i) => <li key={i.id}><strong>{i.title}</strong> → {i.user.name} · {i.status} · {fmtDate(i.createdAt)}</li>)}</ul>
          {!invitations.length && <p className="text-[13px] text-graphite-500">None sent.</p>}
        </Section>
      </div>
    </div>
  );
}

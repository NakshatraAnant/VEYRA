import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { human } from "@/lib/status";
import { respondToQuotation } from "@/app/actions/account";
import { StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Enquiries & appointments", robots: { index: false } };

export default async function EnquiriesPage() {
  const user = await requireUser("/account/enquiries");
  const mine = { OR: [{ userId: user.id }, { email: user.email }] };
  const [bespoke, sourcing, appts, concierge] = await Promise.all([
    prisma.bespokeProject.findMany({ where: mine, orderBy: { createdAt: "desc" } }),
    prisma.sourcingRequest.findMany({ where: mine, orderBy: { createdAt: "desc" }, include: { options: { select: { id: true, description: true, proposedPrice: true, status: true } } } }),
    prisma.appointment.findMany({ where: mine, orderBy: { preferredDate: "desc" } }),
    prisma.conciergeEnquiry.findMany({ where: mine, orderBy: { createdAt: "desc" } }),
  ]);
  const ids = [...bespoke.map((b) => b.id), ...sourcing.map((s) => s.id)];
  const quotes = ids.length ? await prisma.quotation.findMany({ where: { entityId: { in: ids }, status: { in: ["SENT", "ACCEPTED", "DECLINED", "EXPIRED"] } }, orderBy: { createdAt: "desc" } }) : [];
  const quotesFor = (id: string) => quotes.filter((q) => q.entityId === id);
  const Quotes = ({ id }: { id: string }) => (
    <>{quotesFor(id).map((q) => (
      <div key={q.id} className="mt-3 border-t border-ivory-200 pt-3 text-[13px]">
        <p><span className="font-medium">Quotation {q.ref}</span> — {q.title} · {formatMoney(q.amount)} · <StatusPill tone={q.status === "ACCEPTED" ? "good" : "neutral"}>{human(q.status)}</StatusPill></p>
        {q.validUntil && <p className="text-graphite-500">Valid until {q.validUntil.toLocaleDateString("en-IN")}</p>}
        {q.notes && <p className="mt-1 text-graphite">{q.notes}</p>}
        {q.status === "SENT" && (!q.validUntil || q.validUntil > new Date()) && (
          <div className="mt-2 flex gap-2"><form action={respondToQuotation.bind(null, q.id, true)}><button className="btn-primary btn-sm">Accept</button></form><form action={respondToQuotation.bind(null, q.id, false)}><button className="btn-outline btn-sm">Decline</button></form></div>
        )}
      </div>
    ))}</>
  );
  const empty = !bespoke.length && !sourcing.length && !appts.length && !concierge.length;
  return (
    <div className="space-y-12" data-testid="account-enquiries">
      <h2 className="font-serif text-3xl">Enquiries & appointments</h2>
      {empty && <p className="text-[14px] text-graphite-500">Nothing here yet. <Link href="/bespoke" className="underline">Begin a bespoke commission</Link>, <Link href="/sourcing" className="underline">request a gemstone</Link> or <Link href="/concierge/appointment" className="underline">book an appointment</Link>.</p>}
      {bespoke.length > 0 && <section><h3 className="eyebrow text-graphite-500">Bespoke commissions</h3><ul className="mt-4 space-y-4">{bespoke.map((b) => <li key={b.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{b.ref} · {b.category}</span><StatusPill tone="gold">{human(b.status)}</StatusPill></div><p className="mt-2 line-clamp-2 text-[13px] text-graphite-500">{b.inspiration}</p>{b.consultationAt && <p className="mt-1 text-[13px]">Consultation: {b.consultationAt.toLocaleString("en-IN")}</p>}<Quotes id={b.id} /></li>)}</ul></section>}
      {sourcing.length > 0 && <section><h3 className="eyebrow text-graphite-500">Gemstone sourcing</h3><ul className="mt-4 space-y-4">{sourcing.map((s) => <li key={s.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{s.ref} · {s.gemstone}{s.shape ? `, ${s.shape}` : ""}</span><StatusPill tone="gold">{human(s.status)}</StatusPill></div>
        {s.options.length > 0 && <div className="mt-3"><p className="text-[12px] uppercase tracking-wider text-graphite-500">Options proposed</p><ul className="mt-1 space-y-1 text-[13px]">{s.options.map((o) => <li key={o.id}>{o.description}{o.proposedPrice ? ` — ${formatMoney(o.proposedPrice)}` : ""}</li>)}</ul></div>}
        <Quotes id={s.id} /></li>)}</ul></section>}
      {appts.length > 0 && <section><h3 className="eyebrow text-graphite-500">Appointments</h3><ul className="mt-4 divide-y divide-ivory-200 border-y border-ivory-200">{appts.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[14px]"><span>{a.ref} · {human(a.mode)} · {a.purpose}</span><span className="text-graphite-500">{a.preferredDate.toLocaleDateString("en-IN")} ({a.preferredSlot})</span><StatusPill>{human(a.status)}</StatusPill></li>)}</ul></section>}
      {concierge.length > 0 && <section><h3 className="eyebrow text-graphite-500">Concierge</h3><ul className="mt-4 divide-y divide-ivory-200 border-y border-ivory-200">{concierge.map((c) => <li key={c.id} className="py-3 text-[14px]"><div className="flex flex-wrap justify-between gap-2"><span>{c.ref} · {human(c.type)}</span><StatusPill>{human(c.status)}</StatusPill></div><p className="mt-1 line-clamp-1 text-[13px] text-graphite-500">{c.message}</p></li>)}</ul></section>}
    </div>
  );
}

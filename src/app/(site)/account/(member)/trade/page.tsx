import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { human } from "@/lib/status";
import { TradeRequirementForm } from "@/components/forms/account-forms";
import { StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Trade account", robots: { index: false } };

export default async function TradeDashboard() {
  const user = await requireUser("/account/trade");
  const acct = await prisma.tradeAccount.findUnique({ where: { userId: user.id }, include: { application: true, requirements: { orderBy: { createdAt: "desc" } } } });
  if (!acct) redirect("/trade");
  const quotes = await prisma.quotation.findMany({ where: { entityType: "TRADE", entityId: { in: acct.requirements.map((r) => r.id) }, status: { not: "DRAFT" } }, orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-10" data-testid="trade-dashboard">
      <div>
        <h2 className="font-serif text-3xl">Trade account</h2>
        <p className="mt-2 text-[14px] text-graphite">{acct.application?.companyName ?? user.name} · Tier {human(acct.tier)} · <StatusPill tone={acct.status === "ACTIVE" ? "good" : "warn"}>{human(acct.status)}</StatusPill></p>
        <p className="mt-2 text-[14px]">Trade pricing: <strong>{Number(acct.discountPercent)}%</strong> off eligible catalogue prices, applied automatically in your bag when signed in.</p>
      </div>
      <section className="card p-6"><h3 className="mb-5 font-serif text-2xl">New requirement</h3><TradeRequirementForm /></section>
      <section>
        <h3 className="eyebrow text-graphite-500">Requirements</h3>
        {acct.requirements.length ? <ul className="mt-4 divide-y divide-ivory-200 border-y border-ivory-200">{acct.requirements.map((r) => <li key={r.id} className="py-3 text-[14px]"><div className="flex flex-wrap justify-between gap-2"><span className="font-medium">{r.ref} · {human(r.type)}{r.quantity ? ` · qty ${r.quantity}` : ""}</span><StatusPill>{human(r.status)}</StatusPill></div><p className="mt-1 line-clamp-2 text-[13px] text-graphite-500">{r.details}</p>
          {quotes.filter((q) => q.entityId === r.id).map((q) => <p key={q.id} className="mt-1 text-[13px]">Quotation {q.ref}: {formatMoney(q.amount)} · {human(q.status)}</p>)}</li>)}</ul> : <p className="mt-3 text-[14px] text-graphite-500">No requirements submitted yet.</p>}
      </section>
    </div>
  );
}

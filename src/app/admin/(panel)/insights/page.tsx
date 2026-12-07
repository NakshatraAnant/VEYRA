import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { AI_MODEL, aiConfigured, costUsd } from "@/lib/ai/discover";
import { AdminHeader, Section, Stat } from "@/components/admin/ui";

export const metadata = { title: "Insights" };

const PAID = ["PAYMENT_CONFIRMED", "PROCESSING", "AWAITING_PROCUREMENT", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED"] as const;

export default async function Insights() {
  await requireStaff("insights.view");
  const since = new Date(Date.now() - 30 * 86400000);
  const [ai, aiByProvider, discovered, searches, designs, quotes, orders, revenue, demoOrders, boards, wishlist, alerts, occasions, lessons, xp, achievements, members, openBespoke, openEnquiries, registrations] = await Promise.all([
    prisma.aiRequestLog.findMany({ where: { createdAt: { gte: since } }, select: { provider: true, model: true, inputTokens: true, outputTokens: true, ok: true } }),
    prisma.aiRequestLog.groupBy({ by: ["feature", "provider"], where: { createdAt: { gte: since } }, _count: true }),
    prisma.discoveredGem.count(),
    prisma.savedSearch.count(),
    prisma.savedDesign.count({ where: { createdAt: { gte: since } } }),
    prisma.savedDesign.count({ where: { status: "ENQUIRED", createdAt: { gte: since } } }),
    prisma.order.count({ where: { isDemo: false, createdAt: { gte: since }, status: { in: [...PAID] } } }),
    prisma.order.aggregate({ where: { isDemo: false, createdAt: { gte: since }, status: { in: [...PAID] } }, _sum: { total: true } }),
    prisma.order.count({ where: { isDemo: true } }),
    prisma.styleBoard.count(),
    prisma.wishlistItem.count(),
    prisma.productAlert.groupBy({ by: ["kind"], _count: true }),
    prisma.occasion.count(),
    prisma.lessonProgress.count({ where: { completedAt: { gte: since } } }),
    prisma.experienceEvent.aggregate({ where: { createdAt: { gte: since } }, _sum: { xp: true } }),
    prisma.customerAchievement.count(),
    prisma.membership.groupBy({ by: ["tierCode"], _count: true }),
    prisma.bespokeProject.count({ where: { status: { notIn: ["DELIVERED", "CLOSED", "CANCELLED"] } } }),
    prisma.conciergeEnquiry.count({ where: { status: { in: ["NEW", "IN_PROGRESS", "AWAITING_CUSTOMER"] } } }),
    prisma.eventRegistration.count({ where: { status: { not: "CANCELLED" } } }),
  ]);
  const live = ai.filter((a) => a.provider === "anthropic");
  const spend = live.reduce((s, a) => s + costUsd(a.model, a.inputTokens, a.outputTokens), 0);
  const tokens = live.reduce((s, a) => s + a.inputTokens + a.outputTokens, 0);
  const failures = ai.filter((a) => !a.ok).length;
  const n = (kind: string) => alerts.find((a) => a.kind === kind)?._count ?? 0;
  return (
    <div className="space-y-6">
      <AdminHeader title="Insights" sub="Last 30 days unless noted. Demonstration orders are excluded from commerce figures." />

      <Section title="AI usage & cost">
        <p className="mb-3 text-[13px]" data-testid="ai-status">{aiConfigured() ? `Live model configured: ${AI_MODEL}.` : "No AI provider key is configured — discovery runs on the clearly labelled local interpreter and costs nothing."}</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Requests" value={ai.length} />
          <Stat label="Live model requests" value={live.length} />
          <Stat label="Tokens (live)" value={tokens.toLocaleString("en-IN")} />
          <Stat label="Estimated cost" value={`$${spend.toFixed(2)}`} note="From list prices; check the provider console for billing" />
        </div>
        <ul className="mt-3 text-[12.5px] text-graphite-600">{aiByProvider.map((g) => <li key={g.feature + g.provider}>{g.feature} · {g.provider}: {g._count}</li>)}{failures > 0 && <li>Failures (fell back to local): {failures}</li>}</ul>
      </Section>

      <Section title="Discovery">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Gemstones discovered (all time)" value={discovered} />
          <Stat label="Saved searches" value={searches} />
          <Stat label="Atelier designs saved" value={designs} />
          <Stat label="Designs sent for quotation" value={quotes} />
        </div>
      </Section>

      <Section title="Commerce">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Paid orders" value={orders} />
          <Stat label="Paid revenue" value={formatMoney(Number(revenue._sum.total ?? 0), "INR")} />
          <Stat label="Demo orders (excluded)" value={demoOrders} />
        </div>
      </Section>

      <Section title="Retention">
        <div className="grid gap-3 sm:grid-cols-5">
          <Stat label="Style boards" value={boards} />
          <Stat label="Wishlist items" value={wishlist} />
          <Stat label="Back-in-stock alerts" value={n("BACK_IN_STOCK")} />
          <Stat label="Price alerts" value={n("PRICE_CHANGE")} />
          <Stat label="Occasions saved" value={occasions} />
        </div>
      </Section>

      <Section title="Gamification & membership">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Lessons completed" value={lessons} />
          <Stat label="Experience awarded" value={xp._sum.xp ?? 0} />
          <Stat label="Achievements (all time)" value={achievements} />
          <Stat label="Members by tier" value={members.map((m) => `${m.tierCode} ${m._count}`).join(" · ") || "—"} />
        </div>
      </Section>

      <Section title="Operations">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Open bespoke projects" value={openBespoke} href="/admin/enquiries" />
          <Stat label="Open concierge enquiries" value={openEnquiries} href="/admin/enquiries" />
          <Stat label="Event registrations" value={registrations} href="/admin/events" />
        </div>
        <p className="mt-3 text-[12px] text-graphite-500">Web vitals and funnel analytics require an analytics provider (none is connected); figures here are computed from the database only.</p>
      </Section>
    </div>
  );
}

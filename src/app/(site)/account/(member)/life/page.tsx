import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { achievementProgress, evaluateMembership, levelFor, totalXp } from "@/lib/experience";
import { GEM_SCIENCE } from "@/lib/gem-science";
import { toMinor } from "@/lib/money";
import { ActionButton } from "@/components/life/action-button";
import { ensureReferralCode, respondInvitation } from "@/app/actions/experience";

export const metadata: Metadata = { title: "VEYRA Life", robots: { index: false } };

function Card({ n, title, href, cta, children }: { n: number; title: string; href?: string; cta?: string; children: React.ReactNode }) {
  return (
    <section className="border border-stone bg-ivory-50 p-6" aria-labelledby={`life-${n}`}>
      <div className="flex items-baseline justify-between gap-3"><h2 id={`life-${n}`} className="font-serif text-2xl">{title}</h2>{href && <Link href={href} className="shrink-0 text-[11px] uppercase tracking-[0.18em] link-underline">{cta ?? "Open"} →</Link>}</div>
      <div className="mt-3 text-[14px] text-graphite-600">{children}</div>
    </section>
  );
}

export default async function LifePage() {
  const user = await requireUser("/account/life");
  const membership = await evaluateMembership(user.id);
  const today = new Date();
  const [xp, achievements, discovered, lessons, lessonDone, challenges, designs, boards, wish, owned, occasions, regs, invites, searches, alerts, referral, saved, services, profile] = await Promise.all([
    totalXp(user.id), achievementProgress(user.id),
    prisma.discoveredGem.count({ where: { userId: user.id } }),
    prisma.lesson.count({ where: { published: true } }),
    prisma.lessonProgress.count({ where: { userId: user.id, completedAt: { not: null } } }),
    prisma.challenge.findMany({ where: { active: true }, include: { progress: { where: { userId: user.id } } } }),
    prisma.savedDesign.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.styleBoard.findMany({ where: { userId: user.id }, include: { _count: { select: { items: true } } }, take: 3 }),
    prisma.wishlistItem.findMany({ where: { wishlist: { userId: user.id } }, include: { product: { include: { inventory: true } } }, take: 20 }),
    prisma.orderItem.findMany({ where: { order: { userId: user.id, status: "DELIVERED" } }, include: { order: { select: { number: true, createdAt: true, isDemo: true } }, product: { select: { sku: true } } }, orderBy: { order: { createdAt: "desc" } } }),
    prisma.occasion.findMany({ where: { userId: user.id } }),
    prisma.eventRegistration.findMany({ where: { userId: user.id, status: "REGISTERED", event: { startsAt: { gte: today } } }, include: { event: true } }),
    prisma.invitation.findMany({ where: { userId: user.id, status: "SENT" }, orderBy: { createdAt: "desc" } }),
    prisma.savedSearch.count({ where: { userId: user.id } }),
    prisma.productAlert.findMany({ where: { userId: user.id }, include: { product: { select: { name: true, slug: true, price: true } } } }),
    prisma.referralCode.findUnique({ where: { userId: user.id }, include: { _count: { select: { referrals: true } } } }),
    prisma.savedArticle.findMany({ where: { userId: user.id }, include: { article: { select: { title: true, slug: true } } }, take: 3 }),
    prisma.conciergeEnquiry.findMany({ where: { userId: user.id, type: "SERVICE" }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.customerProfile.findUnique({ where: { userId: user.id } }),
  ]);
  const level = levelFor(xp);
  const earned = achievements.filter((a) => a.earnedAt);
  const next = achievements.find((a) => !a.earnedAt);
  const upcoming = occasions.map((o) => { let d = new Date(today.getFullYear(), o.month - 1, o.day); if (d < today) d = new Date(today.getFullYear() + 1, o.month - 1, o.day); return { ...o, next: d }; }).sort((a, b) => +a.next - +b.next).slice(0, 3);
  const unavailable = wish.filter((w) => w.product.inventory && w.product.inventory.onHand - w.product.inventory.reserved <= 0 && (w.product.fulfilment === "READY_STOCK" || w.product.fulfilment === "ONE_OF_ONE")).length;
  const priceMoves = alerts.filter((a) => a.kind === "PRICE_CHANGE" && toMinor(a.product.price) !== toMinor(a.priceAtSave));
  const careDue = owned.filter((o) => +today - +o.order.createdAt > 365 * 864e5).length;
  const prefs = (profile?.preferences ?? {}) as { gemstones?: string[] };

  return (
    <div>
      <p className="eyebrow text-forest">VEYRA Life</p>
      <h2 className="display mt-2 text-4xl">Your world with the house</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card n={1} title="Membership" href="/account/membership" cta="Details"><p className="font-serif text-3xl text-charcoal" data-testid="life-tier">{membership?.tier.name ?? "Discover"}</p><p className="mt-1">{membership?.tier.tagline}</p>{membership?.advisorName && <p className="mt-2">Your advisor: {membership.advisorName}</p>}</Card>
        <Card n={2} title="Experience" href="/account/achievements" cta="Journey"><p className="font-serif text-3xl text-charcoal" data-testid="life-xp">{level.name} · {xp} XP</p><div className="mt-3 h-1 bg-stone"><div className="h-1 bg-forest" style={{ width: `${Math.round(level.progress * 100)}%` }} /></div><p className="mt-2">{level.nextName ? `${level.nextAt! - xp} XP to ${level.nextName}` : "Highest level reached"}</p></Card>
        <Card n={3} title="Achievements" href="/account/achievements">{earned.length} of {achievements.length} earned.{next && <> Next: <strong>{next.name}</strong> ({next.have}/{next.need}).</>}</Card>
        <Card n={4} title="Discovery Passport" href="/gemstones/universe" cta="Explore">{discovered} of {GEM_SCIENCE.length} gemstones discovered. A digital record of learning — not ownership.</Card>
        <Card n={5} title="Academy" href="/academy">{lessonDone} of {lessons} lessons complete.</Card>
        <Card n={6} title="Challenges" href="/academy"><ul className="space-y-1">{challenges.map((c) => <li key={c.id}>{c.title}: {c.progress[0]?.completedAt ? "complete" : `${c.progress[0]?.progress ?? 0}/${c.target}`}</li>)}</ul></Card>
        <Card n={7} title="Signature designs" href="/account/designs">{designs.length ? <ul>{designs.map((d) => <li key={d.id}>{d.name} · v{d.version}{d.status === "ENQUIRED" && " · quotation requested"}</li>)}</ul> : <>No saved designs yet. <Link href="/atelier" className="underline">Open the Atelier</Link>.</>}</Card>
        <Card n={8} title="Style boards" href="/account/boards">{boards.length ? boards.map((b) => `${b.name} (${b._count.items})`).join(" · ") : "Collect pieces into boards you can share."}</Card>
        <Card n={9} title="Wishlist intelligence" href="/wishlist" cta="Wishlist">{wish.length} saved pieces.{unavailable > 0 && ` ${unavailable} currently unavailable.`}{priceMoves.length > 0 ? ` ${priceMoves.length} watched price${priceMoves.length > 1 ? "s have" : " has"} changed.` : " No watched price changes."}</Card>
        <Card n={10} title="Jewellery timeline" href="/account/orders" cta="Orders">{owned.length ? <ul className="space-y-1">{owned.slice(0, 4).map((o) => <li key={o.id}>{o.order.createdAt.getFullYear()} — {o.name}{o.order.isDemo && " [demo]"}</li>)}</ul> : "Delivered pieces will appear here."}</Card>
        <Card n={11} title="Passports & documents" href="/account/documents">{owned.length ? `${owned.length} delivered piece${owned.length > 1 ? "s" : ""} with VEYRA Passport records.` : "No delivered pieces yet."}</Card>
        <Card n={12} title="Care & service" href="/account/documents" cta="Request service">{careDue ? `${careDue} piece${careDue > 1 ? "s" : ""} delivered over a year ago — a complimentary inspection is recommended.` : "No care due."}{services.length > 0 && ` ${services.length} recent service request${services.length > 1 ? "s" : ""}.`}</Card>
        <Card n={13} title="Occasions" href="/account/occasions">{upcoming.length ? <ul>{upcoming.map((o) => <li key={o.id}>{o.label} — {o.next.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</li>)}</ul> : "Save anniversaries and birthdays for gentle reminders."}</Card>
        <Card n={14} title="Events & invitations" href="/events" cta="Events">
          {regs.map((r) => <p key={r.id}>Registered: {r.event.title}</p>)}
          {invites.map((i) => <div key={i.id} className="mt-2 border-t border-stone pt-2"><p className="text-charcoal">{i.title}</p><p>{i.message}</p><div className="mt-2 flex gap-2"><ActionButton className="btn-primary" action={respondInvitation.bind(null, i.id, true)}>Accept</ActionButton><ActionButton action={respondInvitation.bind(null, i.id, false)}>Decline</ActionButton></div></div>)}
          {!regs.length && !invites.length && "No upcoming registrations or invitations."}
        </Card>
        <Card n={15} title="Saved searches & alerts" href="/account/searches">{searches} saved searches · {alerts.length} product alerts.</Card>
        <Card n={16} title="Invite a friend" >{referral ? <><p>Your code: <strong className="font-mono" data-testid="referral-code">{referral.code}</strong></p><p className="mt-1">{referral._count.referrals} friend{referral._count.referrals === 1 ? "" : "s"} joined. Share the link: /account/register?ref={referral.code}</p></> : <ActionButton action={ensureReferralCode} className="btn-outline">Create my invitation code</ActionButton>}<p className="mt-2 text-[12px] text-graphite-500">Referrals earn experience when your friend registers. No discounts or cash rewards are offered.</p></Card>
        <Card n={17} title="Your reading" href="/journal" cta="Journal">{saved.length ? <ul>{saved.map((s) => <li key={s.id}><Link href={`/journal/${s.article.slug}`} className="underline">{s.article.title}</Link></li>)}</ul> : "Save Journal articles to read later."}{prefs.gemstones?.length ? <p className="mt-2">Interests: {prefs.gemstones.join(", ")}.</p> : <p className="mt-2"><Link href="/account/preferences" className="underline">Set your style profile</Link></p>}</Card>
      </div>
      <p className="mt-6 text-[12px] text-graphite-500">Membership by purchase counts delivered, non-demonstration orders only. <Link href="/private-client" className="underline">How membership works</Link>.</p>
    </div>
  );
}

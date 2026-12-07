import Link from "next/link";
import { ActionButton } from "@/components/life/action-button";
import { resaleInterest } from "@/app/actions/experience";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { human } from "@/lib/status";
import { StatusPill } from "@/components/ui/primitives";
import { ReviewForm, ServiceRequestForm } from "@/components/forms/account-forms";

export const metadata: Metadata = { title: "Documents & service", robots: { index: false } };

const RECEIVED = ["DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUND_PROCESSING", "REFUNDED"] as const;
const PAID = ["PAYMENT_CONFIRMED", "PROCESSING", "AWAITING_PROCUREMENT", "MANUFACTURING", "QUALITY_INSPECTION", "READY_FOR_DISPATCH", "SHIPPED", ...RECEIVED] as const;

export default async function DocumentsPage() {
  const user = await requireUser("/account/documents");
  const items = await prisma.orderItem.findMany({
    where: { order: { userId: user.id, status: { in: [...PAID] } } },
    orderBy: { order: { createdAt: "desc" } },
    include: {
      order: { select: { number: true, status: true, createdAt: true } },
      inspectionMedia: { orderBy: { createdAt: "asc" } },
      product: { select: { id: true, slug: true, sku: true, documents: { orderBy: { createdAt: "asc" } }, serviceRecords: { orderBy: { performedAt: "desc" } } } },
    },
  });
  const productIds = [...new Set(items.map((i) => i.productId))];
  const [reviews, requests] = await Promise.all([
    prisma.review.findMany({ where: { userId: user.id, productId: { in: productIds } }, select: { productId: true, status: true } }),
    prisma.conciergeEnquiry.findMany({ where: { userId: user.id, type: "SERVICE" }, orderBy: { createdAt: "desc" } }),
  ]);
  const owned = items.filter((i) => i.order.status === "DELIVERED" || i.order.status === "RETURN_REQUESTED");
  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-4xl">Documents &amp; service</h1>
        <p className="mt-2 max-w-2xl text-[14px] text-graphite-600">Certificates, VEYRA Passport records and service history for pieces you have purchased. Independent laboratory reports are marked as such; VEYRA&apos;s own records are internal documentation, not third-party certification.</p>
      </header>

      <section aria-labelledby="docs-h">
        <h2 id="docs-h" className="font-serif text-2xl">Your pieces</h2>
        <div className="mt-4 space-y-4" data-testid="documents-list">
          {items.map((i) => {
            const review = reviews.find((r) => r.productId === i.productId);
            const received = (RECEIVED as readonly string[]).includes(i.order.status);
            return (
              <article key={i.id} className="border border-ivory-200 bg-ivory-50 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl">{i.name}</h3>
                  <span className="text-[12px] text-graphite-500">Product ID {i.sku} · order <Link href={`/account/orders/${i.order.number}`} className="underline">{i.order.number}</Link> · {human(i.order.status)}</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-[13.5px]">
                  {i.product.documents.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={d.isIndependent ? "good" : "neutral"}>{d.isIndependent ? "Independent laboratory" : "VEYRA internal"}</StatusPill>
                      <span>{d.title}{d.issuer ? ` · ${d.issuer}` : ""}{d.reportNumber ? ` · No. ${d.reportNumber}` : ""}</span>
                      {d.url && <a href={d.url} className="underline" target="_blank" rel="noopener noreferrer">Open</a>}
                      {d.verifyUrl && <a href={d.verifyUrl} className="underline" target="_blank" rel="noopener noreferrer">Verify with issuer</a>}
                    </li>
                  ))}
                  {!i.product.documents.length && <li className="text-graphite-500">No documents are recorded for this piece yet.</li>}
                </ul>
                <p className="mt-3 text-[13px]"><Link href={`/passport/${i.product.sku}`} className="underline">VEYRA Passport record</Link></p>
                {i.inspectionMedia.length > 0 && <div className="mt-3 border-t border-ivory-200 pt-3 text-[13px]" data-testid="inspection-media"><p className="font-medium">Pre-dispatch inspection media</p><div className="mt-2 flex flex-wrap gap-2">{i.inspectionMedia.map((m) => m.type === "VIDEO" ? <video key={m.id} src={m.url} controls className="h-28 bg-onyx" /> : <a key={m.id} href={m.url} target="_blank" rel="noopener noreferrer"><img src={m.url} alt={m.note ?? "Inspection photo"} className="h-28 w-28 object-cover" /></a>)}</div></div>}
                {i.order.status === "DELIVERED" && <div className="mt-3 text-[12.5px] text-graphite-500">Resale and buy-back are planned as a future service. <ActionButton className="underline" action={resaleInterest.bind(null, i.id)} done="Interest recorded — no offer or valuation has been made.">Register interest</ActionButton></div>}
                {i.product.serviceRecords.length > 0 && (
                  <div className="mt-3 border-t border-ivory-200 pt-3 text-[13px]"><p className="font-medium">Service history</p>
                    <ul className="mt-1 space-y-1 text-graphite-600">{i.product.serviceRecords.map((s) => <li key={s.id}>{s.performedAt.toLocaleDateString("en-IN")} · {human(s.type)} — {s.description}</li>)}</ul></div>
                )}
                {received && (review
                  ? <p className="mt-3 text-[12.5px] text-graphite-500">Your review: {review.status === "APPROVED" ? "published" : review.status === "PENDING" ? "awaiting moderation" : "not published"}</p>
                  : <details className="mt-3 text-[13px]"><summary className="cursor-pointer underline">Write a review</summary><ReviewForm productId={i.productId} /></details>)}
              </article>
            );
          })}
          {!items.length && <p className="text-[14px] text-graphite-500">Documents appear here once an order is paid. <Link href="/jewellery" className="underline">Explore the collection</Link>.</p>}
        </div>
      </section>

      <section aria-labelledby="svc-h" className="border-t border-ivory-200 pt-8">
        <h2 id="svc-h" className="font-serif text-2xl">Request a service</h2>
        <p className="mt-1 text-[13.5px] text-graphite-600">Cleaning, resizing, repair or inspection for delivered pieces. VEYRA Concierge confirms feasibility, cost and logistics with you before anything is collected.</p>
        <div className="mt-4 max-w-2xl">
          {owned.length
            ? <ServiceRequestForm items={owned.map((i) => ({ id: i.id, label: `${i.name} · ${i.sku} · ${i.order.number}` }))} />
            : <p className="text-[13.5px] text-graphite-500">Service requests are available once a piece has been delivered.</p>}
        </div>
        {requests.length > 0 && (
          <ul className="mt-6 space-y-2 text-[13.5px]" data-testid="service-requests">{requests.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-2"><strong>{r.ref}</strong> <StatusPill>{human(r.status)}</StatusPill> <span className="text-graphite-600">{r.message.split("\n")[0]}</span></li>)}</ul>
        )}
      </section>
    </div>
  );
}

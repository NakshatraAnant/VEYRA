import Link from "@/components/admin/link";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { moderateReview } from "@/app/actions/aftercare";
import { AdminHeader, Section, fmtDate } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/primitives";

export const metadata = { title: "Reviews" };

export default async function ReviewsAdmin() {
  await requireStaff("content.edit");
  const reviews = await prisma.review.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200, include: { product: { select: { name: true, slug: true, sku: true } }, user: { select: { name: true, email: true } } } });
  const pending = reviews.filter((r) => r.status === "PENDING");
  return (
    <div className="space-y-6">
      <AdminHeader title="Reviews" sub={`${pending.length} awaiting moderation · only verified purchasers can submit; nothing is published without approval`} />
      <Section title="All reviews">
        <div className="space-y-3" data-testid="review-queue">
          {reviews.map((r) => (
            <div key={r.id} className="border border-ivory-200 p-4 text-[13px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><strong>{"★".repeat(r.rating)}</strong> {r.title} · <Link href={`/product/${r.product.slug}`} className="underline">{r.product.name}</Link> ({r.product.sku})</span>
                <StatusPill tone={r.status === "APPROVED" ? "good" : r.status === "REJECTED" ? "bad" : "gold"}>{r.status}</StatusPill>
              </div>
              <p className="mt-2 whitespace-pre-wrap">{r.body}</p>
              <p className="mt-2 text-[11.5px] text-graphite-500">{r.user.name} · {r.user.email} · {r.verifiedPurchase ? "verified purchase" : "unverified"} · {fmtDate(r.createdAt, true)}</p>
              <div className="mt-3 flex gap-3">
                {r.status !== "APPROVED" && <form action={moderateReview.bind(null, r.id, "APPROVED")}><button className="btn-primary btn-sm">Approve</button></form>}
                {r.status !== "REJECTED" && <form action={moderateReview.bind(null, r.id, "REJECTED")}><button className="btn-outline btn-sm">Reject</button></form>}
              </div>
            </div>
          ))}
          {!reviews.length && <p className="text-graphite-500">No reviews yet.</p>}
        </div>
      </Section>
    </div>
  );
}

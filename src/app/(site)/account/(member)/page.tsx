import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cardInclude, toCard } from "@/lib/catalog";
import { wishlistProductIds } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/status";
import { markNotificationsRead } from "@/app/actions/account";
import { ProfileForm, PrivacyRequest } from "@/components/forms/account-forms";
import { ProductGrid } from "@/components/product/product-card";
import { StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountHome() {
  const user = await requireUser();
  const [profile, orders, notifications, viewed, wishlist] = await Promise.all([
    prisma.customerProfile.findUnique({ where: { userId: user.id } }),
    prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.recentlyViewed.findMany({ where: { userId: user.id, product: { status: "PUBLISHED" } }, orderBy: { viewedAt: "desc" }, take: 4, include: { product: { include: cardInclude } } }),
    wishlistProductIds(),
  ]);
  // Simple, explainable recommendations: same categories as recently viewed items (only with analytics/personalisation consent)
  const personalise = profile?.analyticsConsent ?? false;
  const cats = [...new Set(viewed.map((v) => v.product.categoryId))];
  const recs = personalise && cats.length ? await prisma.product.findMany({ where: { status: "PUBLISHED", categoryId: { in: cats }, id: { notIn: viewed.map((v) => v.productId) } }, include: cardInclude, take: 4 }) : [];
  const unread = notifications.filter((n) => !n.readAt).length;
  return (
    <div className="space-y-14">
      <div className="grid gap-6 sm:grid-cols-3">
        <Link href="/account/orders" className="card p-6 hover:border-onyx"><p className="eyebrow text-graphite-500">Orders</p><p className="mt-2 font-serif text-3xl">{orders.length ? orders.length : "—"}</p><p className="text-[13px] text-graphite-500">recent</p></Link>
        <Link href="/wishlist" className="card p-6 hover:border-onyx"><p className="eyebrow text-graphite-500">Wishlist</p><p className="mt-2 font-serif text-3xl">{wishlist.length}</p><p className="text-[13px] text-graphite-500">saved pieces</p></Link>
        <Link href="/account/enquiries" className="card p-6 hover:border-onyx"><p className="eyebrow text-graphite-500">Notifications</p><p className="mt-2 font-serif text-3xl">{unread}</p><p className="text-[13px] text-graphite-500">unread</p></Link>
      </div>

      <section>
        <h2 className="font-serif text-3xl">Recent orders</h2>
        {orders.length ? (
          <ul className="mt-5 divide-y divide-ivory-200 border-y border-ivory-200">
            {orders.map((o) => <li key={o.id}><Link href={`/account/orders/${o.number}`} className="flex flex-wrap items-center justify-between gap-3 py-4 text-[14px] hover:bg-ivory-50"><span className="font-medium">{o.number}</span><span className="text-graphite-500">{o.createdAt.toLocaleDateString("en-IN")}</span><StatusPill>{ORDER_STATUS_LABEL[o.status]}</StatusPill><span>{formatMoney(o.total)}</span></Link></li>)}
          </ul>
        ) : <p className="mt-4 text-[14px] text-graphite-500">No orders yet. <Link href="/jewellery" className="underline">Explore the collections</Link>.</p>}
      </section>

      <section>
        <div className="flex items-end justify-between"><h2 className="font-serif text-3xl">Notifications</h2>{unread > 0 && <form action={markNotificationsRead}><button className="text-[13px] underline">Mark all read</button></form>}</div>
        {notifications.length ? <ul className="mt-5 space-y-3">{notifications.map((n) => <li key={n.id} className={`border-l-2 pl-4 text-[14px] ${n.readAt ? "border-ivory-200 text-graphite-500" : "border-champagne"}`}><p className="font-medium">{n.title}</p><p>{n.body}</p>{n.link && <Link href={n.link} className="text-[13px] underline">View</Link>}</li>)}</ul> : <p className="mt-4 text-[14px] text-graphite-500">Nothing new.</p>}
      </section>

      {viewed.length > 0 && <section><h2 className="mb-6 font-serif text-3xl">Recently viewed</h2><ProductGrid items={viewed.map((v) => toCard(v.product))} wishlist={wishlist} /></section>}
      {recs.length > 0 && <section><h2 className="mb-2 font-serif text-3xl">You may also admire</h2><p className="mb-6 text-[13px] text-graphite-500">Based on categories you recently viewed. You can turn this off below.</p><ProductGrid items={recs.map(toCard)} wishlist={wishlist} /></section>}

      <section className="card p-6 md:p-8">
        <h2 className="font-serif text-3xl">Profile & preferences</h2>
        <div className="mt-6"><ProfileForm user={{ name: user.name, phone: user.phone, email: user.email }} consent={{ marketing: profile?.marketingConsent ?? false, analytics: personalise }} /></div>
      </section>
      <section className="border-t border-ivory-200 pt-8">
        <h2 className="font-serif text-2xl">Privacy</h2>
        <p className="mt-2 max-w-xl text-[14px] text-graphite">You may request a copy or deletion of your personal data. Order records required for tax and legal purposes are retained as described in our <Link href="/policies/privacy" className="underline">Privacy Policy</Link>.</p>
        <div className="mt-4"><PrivacyRequest /></div>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { ActionButton } from "@/components/life/action-button";
import { deleteSearch, toggleAlert } from "@/app/actions/experience";

export const metadata: Metadata = { title: "Saved searches & alerts", robots: { index: false } };

export default async function Searches() {
  const user = await requireUser("/account/searches");
  const [searches, alerts] = await Promise.all([prisma.savedSearch.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }), prisma.productAlert.findMany({ where: { userId: user.id }, include: { product: { select: { name: true, slug: true, price: true } } } })]);
  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-serif text-3xl">Saved searches</h2>
        <p className="mt-1 text-[13px] text-graphite-500">Save any catalogue view with the &ldquo;Save this search&rdquo; button on listing pages.</p>
        <ul className="mt-4 divide-y divide-stone border-y border-stone">{searches.map((s) => <li key={s.id} className="flex items-center justify-between py-3 text-[14px]"><Link href={s.path} className="underline">{s.label}</Link><ActionButton className="text-[12px] underline" action={deleteSearch.bind(null, s.id)}>Remove</ActionButton></li>)}{!searches.length && <li className="py-3 text-[14px] text-graphite-500">No saved searches.</li>}</ul>
      </section>
      <section>
        <h2 className="font-serif text-3xl">Product alerts</h2>
        <ul className="mt-4 divide-y divide-stone border-y border-stone">{alerts.map((a) => <li key={a.id} className="flex items-center justify-between py-3 text-[14px]"><span><Link href={`/product/${a.product.slug}`} className="underline">{a.product.name}</Link> · {a.kind === "BACK_IN_STOCK" ? "back in stock" : `price watch (saved at ${formatMoney(a.priceAtSave, "INR")}, now ${formatMoney(a.product.price, "INR")})`}{a.notifiedAt && " · notified"}</span><ActionButton className="text-[12px] underline" action={toggleAlert.bind(null, a.productId, a.kind as "BACK_IN_STOCK")}>Stop</ActionButton></li>)}{!alerts.length && <li className="py-3 text-[14px] text-graphite-500">No alerts.</li>}</ul>
      </section>
    </div>
  );
}

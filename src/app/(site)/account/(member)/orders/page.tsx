import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/status";
import { EmptyState, StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const orders = await prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { items: { select: { name: true, quantity: true } } } });
  if (!orders.length) return <EmptyState title="No orders yet" body="When you place an order it will appear here with its full progress." action={{ label: "Explore jewellery", href: "/jewellery" }} />;
  return (
    <div>
      <h2 className="font-serif text-3xl">Orders</h2>
      <ul className="mt-6 space-y-4" data-testid="orders-list">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/account/orders/${o.number}`} className="card block p-5 hover:border-onyx">
              <div className="flex flex-wrap items-center justify-between gap-3"><span className="font-medium">{o.number}</span><div className="flex gap-2">{o.isDemo && <StatusPill tone="gold">Demo</StatusPill>}<StatusPill>{ORDER_STATUS_LABEL[o.status]}</StatusPill></div></div>
              <p className="mt-2 text-[13px] text-graphite-500">{o.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })} · {o.items.map((i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ")}</p>
              <p className="mt-2 text-[14px]">{formatMoney(o.total)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

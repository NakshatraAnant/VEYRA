import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { verifyOrderToken } from "@/lib/order-access";
import { demoPaymentsAllowed, env } from "@/lib/env";
import { formatMoney, toMinor } from "@/lib/money";
import { confirmDemoPayment, failDemoPayment } from "@/app/actions/checkout";
import { RazorpayButton } from "@/components/checkout/razorpay-button";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PayPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; failed?: string }> }) {
  const { number } = await params;
  const { t = "", failed } = await searchParams;
  const order = await prisma.order.findUnique({ where: { number }, include: { items: true, payments: { orderBy: { createdAt: "desc" } } } });
  if (!order) notFound();
  const user = await getCurrentUser();
  if (!(verifyOrderToken(number, t) || (user && order.userId === user.id))) notFound();
  if (order.status !== "PENDING_PAYMENT") redirect(`/order/${number}?t=${t}`);
  const payment = order.payments.find((p) => p.status === "CREATED");
  const minutesLeft = order.reservationExpiresAt ? Math.max(0, Math.round((order.reservationExpiresAt.getTime() - Date.now()) / 60000)) : null;
  return (
    <section className="container-luxe max-w-2xl py-16">
      <p className="eyebrow text-champagne-700">Order {order.number}</p>
      <h1 className="display mt-3 text-5xl">Complete payment</h1>
      <p className="mt-3 text-[14px] text-graphite-500">Amount due: <strong className="text-onyx">{formatMoney(order.total, order.currency)}</strong>{minutesLeft !== null && <> · items reserved for about {minutesLeft} more minutes</>}</p>
      {failed && <p role="alert" className="mt-6 border border-danger/30 bg-danger/5 p-4 text-[13px] text-danger">The payment did not go through. No order confirmation has been issued. You can try again below.</p>}
      <ul className="mt-8 divide-y divide-ivory-200 border-y border-ivory-200 text-[14px]">{order.items.map((i) => <li key={i.id} className="flex justify-between py-3"><span>{i.name} × {i.quantity}</span><span>{formatMoney(i.lineTotal)}</span></li>)}</ul>
      <div className="mt-10">
        {order.isDemo ? (
          demoPaymentsAllowed() ? (
            <div className="border-2 border-dashed border-champagne p-6" data-testid="demo-pay">
              <p className="eyebrow text-champagne-700">Demonstration payment</p>
              <p className="mt-3 text-[14px] leading-relaxed">This environment is not connected to a payment provider. Choosing an option below <strong>simulates</strong> the result for development and testing. No money moves and no real transaction is created. The order remains labelled as a demonstration order everywhere it appears.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <form action={confirmDemoPayment.bind(null, number, t)} className="flex-1"><button className="btn-primary w-full" data-testid="demo-pay-success">Simulate successful payment</button></form>
                <form action={failDemoPayment.bind(null, number, t)} className="flex-1"><button className="btn-outline w-full">Simulate failed payment</button></form>
              </div>
            </div>
          ) : <p className="text-danger">Demonstration payments are disabled in this environment.</p>
        ) : payment?.providerOrderId && env.razorpay.keyId ? (
          <RazorpayButton number={number} t={t} client={{ key: env.razorpay.keyId, order_id: payment.providerOrderId, amount: toMinor(order.total), currency: order.currency, prefill_email: order.email, prefill_contact: order.phone, prefill_name: order.customerName }} />
        ) : (
          <p className="text-[14px]">Payment is not available right now. Please <Link href="/concierge" className="underline">contact Concierge</Link> quoting {order.number}.</p>
        )}
      </div>
    </section>
  );
}

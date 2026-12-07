import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteAddress } from "@/app/actions/account";
import { AddressForm } from "@/components/forms/account-forms";
import { StatusPill } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Addresses", robots: { index: false } };

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const addresses = await prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return (
    <div className="space-y-10">
      <h2 className="font-serif text-3xl">Addresses</h2>
      {addresses.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="card p-5 text-[14px]">
              <div className="flex items-center justify-between"><span className="font-medium">{a.label || a.fullName}</span>{a.isDefault && <StatusPill tone="gold">Default</StatusPill>}</div>
              <p className="mt-2 text-graphite">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</p>
              <form action={deleteAddress.bind(null, a.id)} className="mt-3"><button className="text-[13px] text-graphite-500 underline">Remove</button></form>
            </li>
          ))}
        </ul>
      )}
      <section className="card p-6"><h3 className="mb-5 font-serif text-2xl">Add an address</h3><AddressForm /><p className="mt-4 text-[12px] text-graphite-500">Online checkout currently delivers within India.</p></section>
    </div>
  );
}

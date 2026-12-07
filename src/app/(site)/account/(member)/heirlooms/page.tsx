import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HeirloomForm } from "@/components/life/forms";
import { ActionButton } from "@/components/life/action-button";
import { deleteHeirloom } from "@/app/actions/experience";

export const metadata: Metadata = { title: "Heirlooms", robots: { index: false } };

export default async function Heirlooms() {
  const user = await requireUser("/account/heirlooms");
  const list = await prisma.heirloomItem.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl">Heirloom register</h2>
      <p className="text-[14px] text-graphite-500">A private record of family pieces, including those not bought from VEYRA. Entries are your own notes — VEYRA has not inspected or verified them. For restoration or valuation support, <a href="/concierge/appointment?purpose=Heirloom%20restoration" className="underline">book a consultation</a>.</p>
      <HeirloomForm />
      <ul className="space-y-3">{list.map((h) => <li key={h.id} className="border border-stone p-4 text-[14px]"><div className="flex justify-between gap-3"><p className="font-serif text-xl">{h.title}</p><ActionButton className="text-[12px] underline" action={deleteHeirloom.bind(null, h.id)} confirm="Remove this entry?">Remove</ActionButton></div><p className="mt-1">{h.description}</p>{h.provenance && <p className="mt-1 text-graphite-500">{h.provenance}</p>}</li>)}</ul>
    </div>
  );
}

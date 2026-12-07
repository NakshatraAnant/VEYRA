import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { OccasionForm } from "@/components/life/forms";
import { ActionButton } from "@/components/life/action-button";
import { deleteOccasion } from "@/app/actions/experience";

export const metadata: Metadata = { title: "Occasions", robots: { index: false } };

export default async function Occasions() {
  const user = await requireUser("/account/occasions");
  const [list, profile] = await Promise.all([prisma.occasion.findMany({ where: { userId: user.id }, orderBy: [{ month: "asc" }, { day: "asc" }] }), prisma.customerProfile.findUnique({ where: { userId: user.id } })]);
  const remind = ((profile?.preferences ?? {}) as { occasionReminders?: boolean }).occasionReminders ?? false;
  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl">Occasions</h2>
      <p className="text-[14px] text-graphite-500">Reminders are {remind ? "on" : "off"} — change this in <a href="/account/preferences" className="underline">preferences</a>. Reminders appear in your account notifications; email delivery depends on the email provider being configured.</p>
      <OccasionForm />
      <ul className="divide-y divide-stone border-y border-stone">
        {list.map((o) => <li key={o.id} className="flex items-center justify-between py-3 text-[14px]"><span>{o.label} · {new Date(2000, o.month - 1, o.day).toLocaleDateString("en-GB", { day: "numeric", month: "long" })} · {o.kind.toLowerCase()} · {o.remindDaysBefore} days&rsquo; notice</span><ActionButton action={deleteOccasion.bind(null, o.id)} className="text-[12px] underline">Remove</ActionButton></li>)}
        {!list.length && <li className="py-3 text-[14px] text-graphite-500">No occasions saved.</li>}
      </ul>
    </div>
  );
}

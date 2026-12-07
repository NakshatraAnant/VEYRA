import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { describe, type Design } from "@/lib/atelier";
import { formatMoney, fromMinor } from "@/lib/money";
import { EmptyState } from "@/components/ui/primitives";
import { ActionButton } from "@/components/life/action-button";
import { requestDesignQuote } from "@/app/actions/experience";

export const metadata: Metadata = { title: "My designs", robots: { index: false } };

export default async function Designs() {
  const user = await requireUser("/account/designs");
  const designs = await prisma.savedDesign.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const projects = await prisma.bespokeProject.findMany({ where: { id: { in: designs.map((d) => d.bespokeProjectId).filter(Boolean) as string[] } }, select: { id: true, ref: true, status: true } });
  const groups = new Map<string, typeof designs>();
  for (const d of designs) { const k = d.rootId ?? d.id; groups.set(k, [...(groups.get(k) ?? []), d]); }
  if (!designs.length) return <EmptyState title="No saved designs" body="Compose a piece in the Atelier and save it here." action={{ label: "Open the Atelier", href: "/atelier" }} />;
  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl">Signature designs</h2>
      {[...groups.values()].map((versions) => (
        <section key={versions[0].id} className="border border-stone p-5" data-testid="design-group">
          <h3 className="font-serif text-2xl">{versions[versions.length - 1].name}</h3>
          <ul className="mt-3 divide-y divide-stone">
            {versions.sort((a, b) => b.version - a.version).map((d) => {
              const p = projects.find((x) => x.id === d.bespokeProjectId);
              return (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]">
                  <div><p>v{d.version} · {describe(d.selection as Design)}</p><p className="text-[12px] text-graphite-500">Indicative guide {d.estimateMinor ? formatMoney(fromMinor(d.estimateMinor), "INR") : "—"} · saved {d.createdAt.toLocaleDateString("en-IN")}</p></div>
                  <div className="flex gap-2">
                    <Link href={`/atelier?from=${d.id}`} className="btn-outline">Edit as new version</Link>
                    {p ? <Link href="/account/enquiries" className="btn-outline">Quotation {p.ref}</Link> : <ActionButton className="btn-primary" action={requestDesignQuote.bind(null, d.id, "")} done="Quotation requested — the atelier will contact you." testId="design-quote">Request quotation</ActionButton>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

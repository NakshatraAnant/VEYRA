import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { achievementProgress, levelFor, LEVELS, totalXp } from "@/lib/experience";
import { GEM_SCIENCE } from "@/lib/gem-science";

export const metadata: Metadata = { title: "Achievements & collection", robots: { index: false } };

export default async function Achievements() {
  const user = await requireUser("/account/achievements");
  const [xp, list, gems, events] = await Promise.all([totalXp(user.id), achievementProgress(user.id), prisma.discoveredGem.findMany({ where: { userId: user.id } }), prisma.experienceEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 12 })]);
  const level = levelFor(xp);
  const found = new Set(gems.map((g) => g.gemSlug));
  return (
    <div className="space-y-12">
      <section>
        <h2 className="font-serif text-3xl">{level.name} · {xp} XP</h2>
        <ol className="mt-4 flex flex-wrap gap-2 text-[12px]">{LEVELS.map((l, i) => <li key={l.name} className={`border px-3 py-1 ${i <= level.index ? "border-forest text-forest" : "border-stone text-graphite-500"}`}>{l.name} · {l.min}</li>)}</ol>
      </section>
      <section>
        <h2 className="font-serif text-3xl">Achievements</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {list.map((a) => (
            <div key={a.id} className={`border p-5 ${a.earnedAt ? "border-forest bg-forest/5" : "border-stone"}`} data-testid="achievement">
              <p className="text-[11px] uppercase tracking-[0.16em] text-graphite-500">{a.family.toLowerCase()}</p>
              <p className="mt-1 font-serif text-xl">{a.name}</p>
              <p className="mt-1 text-[13px] text-graphite-500">{a.description}</p>
              <p className="mt-2 text-[12px]">{a.earnedAt ? `Earned ${a.earnedAt.toLocaleDateString("en-IN")}` : `${a.have} / ${a.need}`}</p>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-3xl">Digital gemstone collection</h2>
        <p className="mt-1 text-[13px] text-graphite-500">Gemstones you have explored in the Universe. This is a record of discovery and does not represent ownership of any stone.</p>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {GEM_SCIENCE.map((g) => <div key={g.slug} className={`p-3 text-center text-[12px] ${found.has(g.slug) ? "" : "opacity-30"}`}><span className="mx-auto mb-2 block h-8 w-8 rotate-45" style={{ background: g.colour }} />{g.name}</div>)}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-3xl">Recent activity</h2>
        <ul className="mt-3 divide-y divide-stone text-[14px]">{events.map((e) => <li key={e.id} className="flex justify-between py-2"><span>{e.type.replace(/_/g, " ").toLowerCase()} {e.ref && <span className="text-graphite-500">· {e.ref}</span>}</span><span>+{e.xp}</span></li>)}{!events.length && <li className="py-2 text-graphite-500">No activity yet.</li>}</ul>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "VEYRA Academy", description: "Short, factual lessons on gemstones, light and craftsmanship, with quizzes.", alternates: { canonical: "/academy" } };
export const dynamic = "force-dynamic";

export default async function Academy() {
  const user = await getCurrentUser();
  const [lessons, challenges, progress, cprog] = await Promise.all([
    prisma.lesson.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" } }),
    prisma.challenge.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    user ? prisma.lessonProgress.findMany({ where: { userId: user.id } }) : [],
    user ? prisma.challengeProgress.findMany({ where: { userId: user.id } }) : [],
  ]);
  const done = new Set(progress.filter((p) => p.completedAt).map((p) => p.lessonId));
  return (
    <>
      <PageHero eyebrow="VEYRA Academy" title="Learn the language of gemstones" intro="Short lessons written from standard gemmological knowledge, each with a three-question quiz. Learn at your own pace — there are no timers or streaks." crumbs={[{ label: "Home", href: "/" }, { label: "Academy" }]}>
        {user ? <p className="mt-6 text-[14px] text-porcelain/70">{done.size} of {lessons.length} lessons complete.</p> : <p className="mt-6 text-[14px] text-porcelain/70"><Link href="/account/login?next=/academy" className="underline">Sign in</Link> to record your progress.</p>}
      </PageHero>
      <section className="container-luxe py-16">
        <SectionHeading eyebrow="Lessons" title="Foundations to advanced" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {lessons.map((l) => (
            <Link key={l.id} href={`/academy/${l.slug}`} className="group flex flex-col justify-between border border-stone bg-ivory-50 p-6 transition-colors hover:border-forest">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-graphite-500">{l.level.toLowerCase()} · {l.minutes} min{done.has(l.id) && <span className="ml-2 text-forest">· Complete</span>}</p>
                <h3 className="mt-3 font-serif text-2xl group-hover:text-forest">{l.title}</h3>
                <p className="mt-2 text-[14px] text-graphite-500">{l.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="surface-stone py-16">
        <div className="container-luxe">
          <SectionHeading eyebrow="Challenges" title="Gentle goals" intro="Challenges never expire and never cost anything. Progress counts only what you actually do." />
          <div className="grid gap-4 md:grid-cols-3">
            {challenges.map((c) => {
              const p = cprog.find((x) => x.challengeId === c.id);
              const href = c.kind === "IDENTIFY" ? "/academy/identify" : c.kind === "DISCOVER" ? "/gemstones/universe" : "/academy";
              return (
                <Link key={c.id} href={href} className="bg-porcelain p-6">
                  <h3 className="font-serif text-2xl">{c.title}</h3>
                  <p className="mt-2 text-[14px] text-graphite-500">{c.description}</p>
                  <div className="mt-4 h-1 bg-stone"><div className="h-1 bg-forest" style={{ width: `${Math.min(100, ((p?.progress ?? 0) / c.target) * 100)}%` }} /></div>
                  <p className="mt-2 text-[12px] text-graphite-500">{p?.completedAt ? "Completed" : `${p?.progress ?? 0} / ${c.target}`}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { saveAchievement, saveChallenge, saveLesson } from "@/app/actions/admin/experience";
import { ActionForm, AdminFlash, Check, F } from "@/components/admin/action-form";
import { AdminHeader, Section, Stat } from "@/components/admin/ui";
import { allValidDesigns, ATELIER, DIMENSIONS } from "@/lib/atelier";

export const metadata = { title: "Academy & gamification" };

const RULES = [
  "Diamonds are faceted, never cut as cabochons; opal is cabochon only.",
  "Cabochons are set in a bezel or four claws, never with a halo.",
  "Six claws only on round, oval and cushion shapes; pear shapes are never set in four claws.",
  "Ring stones softer than Mohs 7 are bezel-set; emeralds are never set in six claws.",
  "Earrings are made up to 1.50 ct per stone.",
];

export default async function ExperienceAdmin() {
  await requireStaff("experience.edit");
  const [lessons, challenges, achievements, progress, earned, xp] = await Promise.all([
    prisma.lesson.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { _count: { select: { progress: true } } } }),
    prisma.challenge.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { progress: { where: { completedAt: { not: null } } } } } } }),
    prisma.achievement.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { earned: true } } } }),
    prisma.lessonProgress.count({ where: { completedAt: { not: null } } }),
    prisma.customerAchievement.count(),
    prisma.experienceEvent.aggregate({ _sum: { xp: true } }),
  ]);
  const combos = allValidDesigns().length;
  const total = DIMENSIONS.reduce((n, d) => n * ATELIER[d].length, 1);
  return (
    <div className="space-y-6">
      <AdminFlash />
      <AdminHeader title="Academy & gamification" sub="Lessons, challenges and achievements. Experience is only awarded for verifiable actions; there are no streaks, leaderboards or spin-to-win mechanics." />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Lessons" value={lessons.length} />
        <Stat label="Lessons completed" value={progress} />
        <Stat label="Achievements earned" value={earned} />
        <Stat label="Experience awarded" value={xp._sum.xp ?? 0} />
      </div>

      <Section title="Lessons">
        <div className="space-y-3" data-testid="admin-lessons">
          {lessons.map((l) => (
            <details key={l.id} className="border border-ivory-200 p-3 text-[13px]">
              <summary className="cursor-pointer"><strong>{l.title}</strong> · {l.level} · {l.xp} XP · {l._count.progress} learners {l.published ? "" : "· draft"}</summary>
              <LessonForm action={saveLesson.bind(null, l.id)} l={l} />
            </details>
          ))}
          <details className="border border-dashed border-ivory-300 p-3 text-[13px]">
            <summary className="cursor-pointer font-semibold">New lesson</summary>
            <LessonForm action={saveLesson.bind(null, null)} />
          </details>
        </div>
      </Section>

      <Section title="Challenges">
        <div className="grid gap-3 md:grid-cols-2">
          {challenges.map((c) => (
            <ActionForm key={c.id} action={saveChallenge.bind(null, c.id)} className="border border-ivory-200 p-3">
              <p className="text-[12px] text-graphite-500">{c.kind} · completed by {c._count.progress}</p>
              <F label="Title" name="title" defaultValue={c.title} />
              <F label="Description" name="description" defaultValue={c.description} as="textarea" rows={2} />
              <div className="grid grid-cols-2 gap-3"><F label="Target" name="target" type="number" defaultValue={c.target} /><F label="XP" name="xp" type="number" defaultValue={c.xp} /></div>
              <Check label="Active" name="active" defaultChecked={c.active} />
            </ActionForm>
          ))}
        </div>
      </Section>

      <Section title="Achievements">
        <div className="grid gap-3 md:grid-cols-2">
          {achievements.map((a) => (
            <ActionForm key={a.id} action={saveAchievement.bind(null, a.id)} className="border border-ivory-200 p-3">
              <p className="text-[12px] text-graphite-500">{a.code} · {a.family} · earned by {a._count.earned}</p>
              <F label="Name" name="name" defaultValue={a.name} />
              <F label="Description" name="description" defaultValue={a.description} as="textarea" rows={2} />
              <F label="XP" name="xp" type="number" defaultValue={a.xp} />
              <F label="Rule (JSON)" name="rule" defaultValue={JSON.stringify(a.rule)} hint="type: LESSONS_COMPLETED | GEMS_DISCOVERED | CHALLENGES_COMPLETED | DESIGNS_SAVED | BOARDS_CREATED | EVENTS_ATTENDED | DELIVERED_ORDERS | MEMBERSHIP_TIER; count, gemstone, tier" />
              <Check label="Active" name="active" defaultChecked={a.active} />
            </ActionForm>
          ))}
        </div>
      </Section>

      <Section title="Atelier manufacturability">
        <p className="text-[13px]" data-testid="admin-atelier-count">{combos.toLocaleString("en-IN")} of {total.toLocaleString("en-IN")} combinations can be made; only those are offered in the configurator and every saved design is re-validated on the server.</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px]">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="mt-3 text-[12px] text-graphite-500">Rules live in <code>src/lib/atelier.ts</code> so the client and server share one definition; changing them is a code change reviewed with the workshop.</p>
      </Section>
    </div>
  );
}

type L = { title: string; slug: string; summary: string; body: string; questions: unknown; gemstoneSlug: string | null; level: string; xp: number; minutes: number; published: boolean };
function LessonForm({ action, l }: { action: Parameters<typeof ActionForm>[0]["action"]; l?: L }) {
  return (
    <ActionForm action={action} className="mt-3">
      <div className="grid gap-3 md:grid-cols-2">
        <F label="Title" name="title" defaultValue={l?.title} required />
        <F label="Slug" name="slug" defaultValue={l?.slug} hint="Leave blank to derive from the title" />
        <F label="Gemstone slug" name="gemstoneSlug" defaultValue={l?.gemstoneSlug} />
        <F label="Level" name="level" as="select" defaultValue={l?.level ?? "FOUNDATION"} options={["FOUNDATION", "INTERMEDIATE", "ADVANCED"]} />
        <F label="XP" name="xp" type="number" defaultValue={l?.xp ?? 20} />
        <F label="Minutes" name="minutes" type="number" defaultValue={l?.minutes ?? 5} />
      </div>
      <F label="Summary" name="summary" defaultValue={l?.summary} required />
      <F label="Body" name="body" defaultValue={l?.body} as="textarea" rows={6} required />
      <F label="Questions (JSON)" name="questions" as="textarea" rows={6} defaultValue={JSON.stringify(l?.questions ?? [{ q: "", options: ["", ""], answer: 0, explain: "" }], null, 1)} hint='[{"q":"…","options":["…","…"],"answer":0,"explain":"…"}] — answer is the zero-based index of the correct option' />
      <Check label="Published" name="published" defaultChecked={l?.published ?? false} />
    </ActionForm>
  );
}

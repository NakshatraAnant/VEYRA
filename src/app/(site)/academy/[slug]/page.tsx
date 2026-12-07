import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { LessonQuiz } from "@/components/academy/quiz";
import { Breadcrumbs } from "@/components/ui/primitives";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = await prisma.lesson.findUnique({ where: { slug: (await params).slug } });
  return l ? { title: `${l.title} | VEYRA Academy`, description: l.summary } : {};
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const l = await prisma.lesson.findUnique({ where: { slug: (await params).slug } });
  if (!l || !l.published) notFound();
  // Answers stay on the server; the client receives only questions and options.
  const questions = (l.questions as { q: string; options: string[] }[]).map(({ q, options }) => ({ q, options }));
  return (
    <article className="container-luxe max-w-3xl py-12 md:py-16">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Academy", href: "/academy" }, { label: l.title }]} />
      <p className="eyebrow mt-10 text-forest">{l.level.toLowerCase()} · {l.minutes} min read</p>
      <h1 className="display mt-3 text-5xl">{l.title}</h1>
      <div className="prose-luxe mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(l.body) }} />
      {l.gemstoneSlug && <p className="mt-6 text-[14px]"><Link href={`/gemstones/universe?gem=${l.gemstoneSlug}`} className="link-underline">See it in the Gemstone Universe →</Link></p>}
      <h2 className="mt-14 font-serif text-3xl">Quiz</h2>
      <div className="mt-6"><LessonQuiz slug={l.slug} questions={questions} /></div>
    </article>
  );
}

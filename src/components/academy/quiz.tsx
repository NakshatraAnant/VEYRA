"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { submitLesson } from "@/app/actions/experience";

type Q = { q: string; options: string[] };

export function LessonQuiz({ slug, questions }: { slug: string; questions: Q[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [result, setResult] = useState<Awaited<ReturnType<typeof submitLesson>> | null>(null);
  const [pending, start] = useTransition();
  const done = result?.ok ? result : null;
  return (
    <form className="space-y-8" onSubmit={(e) => { e.preventDefault(); if (answers.some((a) => a === null)) return; start(async () => setResult(await submitLesson(slug, answers as number[]))); }} data-testid="lesson-quiz">
      {questions.map((q, i) => (
        <fieldset key={i} className="border-t border-stone pt-6">
          <legend className="font-serif text-2xl">{i + 1}. {q.q}</legend>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {q.options.map((o, j) => (
              <label key={j} className={clsx("flex cursor-pointer items-center gap-3 border px-4 py-3 text-[14px]", answers[i] === j ? "border-forest bg-forest/5" : "border-stone", done && j === answers[i] && (done.correct[i] ? "border-forest" : "border-danger"))}>
                <input type="radio" name={`q${i}`} checked={answers[i] === j} disabled={!!done} onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))} /> {o}
              </label>
            ))}
          </div>
          {done && <p className={clsx("mt-3 text-[13px]", done.correct[i] ? "text-forest" : "text-danger")}>{done.correct[i] ? "Correct. " : "Not quite. "}{done.explain[i]}</p>}
        </fieldset>
      ))}
      {result && !result.ok && <p className="text-danger text-[14px]" role="alert">{result.error}</p>}
      {done ? (
        <div className="bg-ivory-100 p-6" role="status" data-testid="quiz-result">
          <p className="font-serif text-3xl">{done.score}% — {done.passed ? "lesson complete" : "try again when you're ready"}</p>
          {!done.signedIn && <p className="mt-2 text-[14px] text-graphite-500"><Link href={`/account/login?next=/academy/${slug}`} className="underline">Sign in</Link> to record your progress and earn Academy achievements.</p>}
          <div className="mt-4 flex gap-3"><Link href="/academy" className="btn-primary">Back to the Academy</Link>{!done.passed && <button type="button" className="btn-outline" onClick={() => { setResult(null); setAnswers(questions.map(() => null)); }}>Retake</button>}</div>
        </div>
      ) : (
        <button className="btn-primary" disabled={pending || answers.some((a) => a === null)}>{pending ? "Checking…" : "Check my answers"}</button>
      )}
    </form>
  );
}

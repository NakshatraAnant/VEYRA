"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { checkIdentify } from "@/app/actions/experience";
import type { GemScience } from "@/lib/gem-science";

function shuffle<T>(a: T[], seed: number) { const r = [...a]; let s = seed; for (let i = r.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

/** Identify the Gemstone: clues are real species properties; the answer is checked on the server. No timers, no streak pressure. */
export function IdentifyGame({ gems, signedIn }: { gems: GemScience[]; signedIn: boolean }) {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [res, setRes] = useState<{ correct: boolean; answer: string; progress: number } | null>(null);
  const [pending, start] = useTransition();
  const order = useMemo(() => shuffle(gems.filter((g) => g.slug !== "citrine"), 7), [gems]);
  const target = order[round % order.length];
  const options = useMemo(() => shuffle([target, ...shuffle(gems.filter((g) => g.family !== target.family && g.slug !== "citrine"), round + 3).slice(0, 3)], round + 11), [target, gems, round]);
  const guess = (slug: string) => { setPicked(slug); start(async () => { const r = await checkIdentify(target.slug, slug); if (r.ok) setRes(r); }); };
  return (
    <div className="mx-auto max-w-2xl" data-testid="identify-game">
      <p className="text-[12px] uppercase tracking-[0.2em] text-graphite-500">Round {round + 1}</p>
      <dl className="mt-4 grid grid-cols-2 gap-y-2 border-y border-stone py-5 text-[15px]">
        <dt className="text-graphite-500">Refractive index</dt><dd>{target.ri[0].toFixed(3)}–{target.ri[1].toFixed(3)}</dd>
        <dt className="text-graphite-500">Hardness (Mohs)</dt><dd>{target.mohs}</dd>
        <dt className="text-graphite-500">Crystal system</dt><dd>{target.crystal}</dd>
        <dt className="text-graphite-500">Species / group</dt><dd>{target.family === "Corundum" || target.family === "Beryl" || target.family === "Quartz" ? target.family : "—"}</dd>
      </dl>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {options.map((o) => (
          <button key={o.slug} type="button" disabled={!!res || pending} onClick={() => guess(o.slug)} className={`border px-4 py-4 text-left font-serif text-xl transition-colors ${res && o.slug === target.slug ? "border-forest bg-forest/10" : res && o.slug === picked ? "border-danger" : "border-stone hover:border-charcoal"}`}>{o.name}</button>
        ))}
      </div>
      {res && (
        <div className="mt-6" role="status">
          <p className="font-serif text-2xl">{res.correct ? "Correct" : `It was ${res.answer}`}</p>
          <p className="mt-1 text-[14px] text-graphite-500">{signedIn ? `${res.progress} species identified so far.` : <><Link href="/account/login?next=/academy/identify" className="underline">Sign in</Link> to count towards the challenge.</>}</p>
          <button className="btn-primary mt-4" onClick={() => { setRound((r) => r + 1); setRes(null); setPicked(null); }}>Next gemstone</button>
        </div>
      )}
    </div>
  );
}

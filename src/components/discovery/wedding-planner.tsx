"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

const STEPS: { weeks: number; title: string; body: string; href: string }[] = [
  { weeks: 20, title: "Begin a bespoke commission", body: "Design, stone sourcing, approvals and making typically take 8–14 weeks.", href: "/bespoke" },
  { weeks: 16, title: "Choose the engagement ring", body: "Configured rings are made to order; allow time for sizing and any changes.", href: "/jewellery/engagement-rings" },
  { weeks: 12, title: "Wedding bands", body: "Try band profiles against the engagement ring; contour bands may be needed.", href: "/jewellery/wedding-bands" },
  { weeks: 10, title: "Bridal suite & family gifts", body: "Matched sets and gifts for family members.", href: "/jewellery/jewellery-sets" },
  { weeks: 4, title: "Final fittings & insurance", body: "Confirm sizes, collect documentation, and arrange insurance for delivered pieces.", href: "/account/documents" },
  { weeks: 1, title: "Cleaning before the day", body: "A complimentary clean and inspection for VEYRA pieces.", href: "/account/documents" },
];

export function WeddingPlanner() {
  const [date, setDate] = useState("");
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem("veyra:wedding") ?? "{}"); if (s.date) setDate(s.date); if (s.done) setDone(s.done); } catch {} }, []);
  useEffect(() => { localStorage.setItem("veyra:wedding", JSON.stringify({ date, done })); }, [date, done]);
  const d = date ? new Date(date) : null;
  return (
    <div data-testid="wedding-planner">
      <label className="text-[12px] uppercase tracking-[0.16em] text-graphite-500">Wedding date<input type="date" className="input mt-2 max-w-xs" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <ol className="mt-8 divide-y divide-stone border-y border-stone">
        {STEPS.map((s, i) => {
          const by = d ? new Date(+d - s.weeks * 7 * 864e5) : null;
          const late = by && by < new Date() && !done.includes(i);
          return (
            <li key={s.title} className="grid gap-3 py-5 sm:grid-cols-[auto_180px_1fr_auto] sm:items-center">
              <input type="checkbox" checked={done.includes(i)} onChange={(e) => setDone(e.target.checked ? [...done, i] : done.filter((x) => x !== i))} aria-label={`Mark "${s.title}" done`} />
              <p className={`text-[13px] ${late ? "text-danger" : "text-graphite-500"}`}>{by ? `${late ? "Ideally by " : "By "}${by.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : `${s.weeks} weeks before`}</p>
              <div><p className="font-serif text-xl">{s.title}</p><p className="text-[14px] text-graphite-500">{s.body}</p></div>
              <Link href={s.href} className="text-[11px] uppercase tracking-[0.16em] link-underline">Open →</Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

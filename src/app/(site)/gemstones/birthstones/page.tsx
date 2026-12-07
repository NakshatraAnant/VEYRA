import type { Metadata } from "next";
import Link from "next/link";
import { BIRTHSTONES, gemBySlug } from "@/lib/gem-science";
import { Breadcrumbs } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Birthstone Constellation", description: "The twelve months and their birthstones, arranged as a constellation.", alternates: { canonical: "/gemstones/birthstones" } };

export default function Birthstones() {
  const R = 210, C = 260;
  const pts = BIRTHSTONES.map((b, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; return { ...b, x: C + Math.cos(a) * R, y: C + Math.sin(a) * R }; });
  return (
    <div className="world-universe min-h-screen">
      <div className="container-luxe py-12 md:py-16">
        <div className="[&_a]:text-porcelain/60 [&_span]:text-porcelain/60 [&_[aria-current]]:text-porcelain"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gemstones", href: "/gemstones" }, { label: "Birthstones" }]} /></div>
        <h1 className="display mt-10 text-5xl md:text-7xl">The Birthstone Constellation</h1>
        <p className="mt-4 max-w-2xl text-[15px] text-porcelain/70">The commonly used modern list. Traditions differ between countries — birthstones are a convention, not a property of the stones.</p>
        <div className="mt-12 grid items-center gap-12 lg:grid-cols-[520px_1fr]">
          <svg viewBox="0 0 520 520" className="mx-auto w-full max-w-[520px]" role="img" aria-label="Twelve months arranged in a circle, each marked with its birthstone colour">
            <circle cx={C} cy={C} r={R} fill="none" stroke="#f1eee7" strokeOpacity="0.08" />
            <polyline points={[...pts, pts[0]].map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#b4a48a" strokeOpacity="0.35" />
            {pts.map((p) => {
              const g = p.gems[0] ? gemBySlug(p.gems[0]) : null;
              return (
                <a key={p.month} href={`#m${p.month}`}>
                  <circle cx={p.x} cy={p.y} r="14" fill={g?.colour ?? "#d8d0c3"} fillOpacity={g ? 1 : 0.25} stroke="#f1eee7" strokeOpacity="0.4" />
                  <text x={p.x} y={p.y + (p.y > C ? 34 : -24)} textAnchor="middle" fill="#f1eee7" fillOpacity="0.7" fontSize="12" letterSpacing="2">{p.name.slice(0, 3).toUpperCase()}</text>
                </a>
              );
            })}
          </svg>
          <ol className="grid gap-x-8 sm:grid-cols-2">
            {BIRTHSTONES.map((b) => (
              <li key={b.month} id={`m${b.month}`} className="border-b border-porcelain/10 py-4">
                <p className="text-[11px] uppercase tracking-[0.2em] text-porcelain/50">{b.name}</p>
                {b.gems.length ? (
                  <p className="mt-1 flex flex-wrap gap-x-4 font-serif text-2xl">{b.gems.map((s) => <Link key={s} href={`/gemstones/universe?gem=${s}`} className="hover:text-champagne">{gemBySlug(s)!.name}</Link>)}</p>
                ) : <p className="mt-1 text-[13px] text-porcelain/60">{b.note}</p>}
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-12 flex flex-wrap gap-3"><Link href="/product/personalised-birthstone-ring-0007" className="btn-gold">Personalised birthstone ring</Link><Link href="/gifts" className="btn-outline-light">Gift finder</Link></div>
      </div>
    </div>
  );
}

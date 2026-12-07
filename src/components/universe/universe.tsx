"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { LazyInspector } from "@/components/three/lazy-inspector";
import { criticalAngle, meanRi, type GemScience } from "@/lib/gem-science";
import { discoverGem } from "@/app/actions/experience";

type Gem = GemScience & { guide: boolean; pieces: number };

export function GemUniverse({ gems, initial, discovered: initialDiscovered, signedIn }: { gems: Gem[]; initial: string; discovered: string[]; signedIn: boolean }) {
  const [slug, setSlug] = useState(initial);
  const [compare, setCompare] = useState<string | null>(null);
  const [discovered, setDiscovered] = useState(new Set(initialDiscovered));
  const [note, setNote] = useState<string | null>(null);
  const gem = gems.find((g) => g.slug === slug) ?? gems[0];
  const other = compare ? gems.find((g) => g.slug === compare) : null;

  useEffect(() => {
    let live = true;
    discoverGem(gem.slug).then((r) => {
      if (!live || !r.ok) return;
      if (r.signedIn && r.isNew) { setDiscovered((s) => new Set(s).add(gem.slug)); setNote(`${gem.name} added to your Discovery Passport (${r.total} of ${gems.length}).`); }
      else if (!r.signedIn) setNote(null);
    });
    return () => { live = false; };
  }, [gem.slug, gem.name, gems.length]);

  const row = (label: string, a: React.ReactNode, b?: React.ReactNode) => (
    <div className="grid grid-cols-[9rem_1fr_1fr] gap-3 border-b border-porcelain/10 py-2.5 text-[13px]">
      <dt className="text-porcelain/50">{label}</dt><dd>{a}</dd>{other !== undefined && other !== null && <dd className="text-champagne">{b}</dd>}
    </div>
  );
  const fmtRi = (g: GemScience) => `${g.ri[0].toFixed(3)}–${g.ri[1].toFixed(3)}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr_380px]">
      <nav aria-label="Gemstones" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-1 lg:px-0">
        {gems.map((g) => (
          <button key={g.slug} onClick={() => setSlug(g.slug)} aria-pressed={g.slug === slug} className={clsx("flex shrink-0 items-center gap-3 px-3 py-2 text-left text-[13px] transition-colors", g.slug === slug ? "bg-porcelain/10 text-porcelain" : "text-porcelain/60 hover:text-porcelain")}>
            <span className="h-3 w-3 rotate-45" style={{ background: g.colour }} />
            {g.name}
            {discovered.has(g.slug) && <span className="ml-auto text-[10px] text-champagne" aria-label="discovered">◆</span>}
          </button>
        ))}
      </nav>

      <div>
        <div className="relative aspect-square w-full overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#2b2c28,#171816_70%)] md:aspect-[4/3]" data-testid="universe-stage">
          <LazyInspector key={gem.slug} colour={gem.colour} ior={meanRi(gem)} cut={gem.slug === "opal" ? "cabochon" : ["emerald", "aquamarine", "topaz", "tourmaline"].includes(gem.slug) ? "step" : "brilliant"} label={`3D model of a generic ${gem.name.toLowerCase()} — illustrative, not a specific stone`} />
          <p className="pointer-events-none absolute left-4 top-4 text-[10px] uppercase tracking-[0.2em] text-porcelain/50">Generic model · illustrative colour · drag to rotate, scroll to zoom</p>
        </div>
        <p className="mt-3 min-h-5 text-[13px] text-champagne" aria-live="polite">{note ?? (signedIn ? `${discovered.size} of ${gems.length} gemstones in your Discovery Passport.` : <><Link href="/account/login?next=/gemstones/universe" className="underline">Sign in</Link> to keep a Discovery Passport of the stones you explore.</>)}</p>
      </div>

      <aside>
        <p className="eyebrow text-champagne">{gem.species} · {gem.crystal}</p>
        <h2 className="mt-2 font-serif text-5xl" data-testid="universe-gem-name">{gem.name}</h2>
        <label className="mt-6 flex items-center gap-3 text-[12px] text-porcelain/60">
          Compare with
          <select value={compare ?? ""} onChange={(e) => setCompare(e.target.value || null)} className="border border-porcelain/20 bg-transparent px-2 py-1 text-porcelain">
            <option value="" className="text-charcoal">—</option>
            {gems.filter((g) => g.slug !== gem.slug).map((g) => <option key={g.slug} value={g.slug} className="text-charcoal">{g.name}</option>)}
          </select>
        </label>
        <dl className="mt-4">
          {other && <div className="grid grid-cols-[9rem_1fr_1fr] gap-3 py-2 text-[11px] uppercase tracking-[0.16em] text-porcelain/50"><span /> <span>{gem.name}</span><span className="text-champagne">{other.name}</span></div>}
          {row("Refractive index", fmtRi(gem), other && fmtRi(other))}
          {row("Critical angle", `${criticalAngle(meanRi(gem)).toFixed(1)}°`, other && `${criticalAngle(meanRi(other)).toFixed(1)}°`)}
          {row("Dispersion", gem.dispersion ?? "—", other && (other.dispersion ?? "—"))}
          {row("Hardness (Mohs)", gem.mohs, other?.mohs)}
          {row("Lustre", gem.lustre, other?.lustre)}
        </dl>
        <p className="mt-5 text-[13px] leading-relaxed text-porcelain/70"><span className="text-porcelain/50">Common treatments: </span>{gem.commonTreatments}</p>
        <p className="mt-3 text-[11px] text-porcelain/40">Typical values for the species from standard gemmological references. Individual stones vary.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {gem.pieces > 0 && <Link href={`/search?q=${encodeURIComponent(gem.name)}`} className="btn-gold">View {gem.pieces} piece{gem.pieces === 1 ? "" : "s"}</Link>}
          {gem.guide && <Link href={`/gemstones/${gem.slug}`} className="btn-outline-light">Gemstone guide</Link>}
          <Link href="/gemstones/light" className="btn-outline-light">See it in the light studio</Link>
        </div>
      </aside>
    </div>
  );
}

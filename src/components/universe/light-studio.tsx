"use client";
import { useMemo, useState } from "react";
import { criticalAngle, meanRi, type GemScience } from "@/lib/gem-science";
import { profile, traceRay, type V } from "@/lib/optics";

const S = 150;
const tx = (v: V) => `${(v[0] * S + 240).toFixed(1)},${(-v[1] * S + 200).toFixed(1)}`;
const SPECTRUM = [["#d23c3c", -0.5], ["#e1a33b", -0.17], ["#3f9f5a", 0.17], ["#4a63c8", 0.5]] as const;

export function LightStudio({ gems }: { gems: GemScience[] }) {
  const [slug, setSlug] = useState("diamond");
  const [angle, setAngle] = useState(12);
  const [entry, setEntry] = useState(0.22);
  const [depth, setDepth] = useState(0.86);
  const [exaggerate, setExaggerate] = useState(true);
  const gem = gems.find((g) => g.slug === slug)!;
  const n = meanRi(gem);
  const disp = (gem.dispersion ?? 0) * (exaggerate ? 8 : 1);
  const rays = useMemo(() => SPECTRUM.map(([c, k]) => ({ c, ...traceRay(n + disp * k, entry, angle, depth) })), [n, disp, entry, angle, depth]);
  const main = traceRay(n, entry, angle, depth);
  const poly = profile(depth);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <div className="bg-obsidian p-4">
        <svg viewBox="0 0 480 400" className="w-full" role="img" aria-label={`Ray diagram for ${gem.name}: ${main.events.join("; ") || "no internal path"}`} data-testid="light-svg">
          <polygon points={poly.map(tx).join(" ")} fill={`${gem.colour}22`} stroke="#d8d0c3" strokeWidth="1.2" />
          <line x1="0" y1={200 - 0.32 * S} x2="480" y2={200 - 0.32 * S} stroke="#d8d0c3" strokeOpacity="0.08" />
          {rays.map((r) => r.segs.map((s, i) => <line key={r.c + i} x1={tx(s.from).split(",")[0]} y1={tx(s.from).split(",")[1]} x2={tx(s.to).split(",")[0]} y2={tx(s.to).split(",")[1]} stroke={s.kind === "in" ? "#f1eee7" : r.c} strokeWidth={s.kind === "in" ? 2 : 1.4} strokeOpacity={s.kind === "out" ? 1 : 0.85} />))}
        </svg>
      </div>
      <div>
        <label className="block text-[12px] uppercase tracking-[0.16em] text-graphite-500">Gemstone
          <select value={slug} onChange={(e) => setSlug(e.target.value)} className="input mt-2" data-testid="light-gem">{gems.map((g) => <option key={g.slug} value={g.slug}>{g.name}</option>)}</select>
        </label>
        <label className="mt-5 block text-[12px] uppercase tracking-[0.16em] text-graphite-500">Angle of light: {angle}°
          <input type="range" min={-40} max={40} value={angle} onChange={(e) => setAngle(+e.target.value)} className="mt-2 w-full accent-forest" />
        </label>
        <label className="mt-5 block text-[12px] uppercase tracking-[0.16em] text-graphite-500">Entry point on the table
          <input type="range" min={-0.5} max={0.5} step={0.01} value={entry} onChange={(e) => setEntry(+e.target.value)} className="mt-2 w-full accent-forest" />
        </label>
        <label className="mt-5 block text-[12px] uppercase tracking-[0.16em] text-graphite-500">Pavilion depth: {depth < 0.75 ? "shallow" : depth > 0.95 ? "deep" : "well proportioned"}
          <input type="range" min={0.55} max={1.2} step={0.01} value={depth} onChange={(e) => setDepth(+e.target.value)} className="mt-2 w-full accent-forest" />
        </label>
        <label className="mt-5 flex items-center gap-2 text-[13px]"><input type="checkbox" checked={exaggerate} onChange={(e) => setExaggerate(e.target.checked)} /> Exaggerate dispersion ×8 so the colours separate visibly</label>
        <dl className="mt-6 grid grid-cols-2 gap-y-2 border-t border-stone pt-5 text-[13px]">
          <dt className="text-graphite-500">Refractive index</dt><dd data-testid="light-ri">{n.toFixed(3)}</dd>
          <dt className="text-graphite-500">Critical angle</dt><dd>{criticalAngle(n).toFixed(1)}°</dd>
          <dt className="text-graphite-500">Dispersion</dt><dd>{gem.dispersion ?? "not meaningful (amorphous)"}</dd>
        </dl>
        <ol className="mt-5 space-y-1 text-[13px] text-graphite-500" aria-live="polite">{main.events.map((e, i) => <li key={i}>{i + 1}. {e}</li>)}</ol>
        <p className="mt-5 text-[11px] text-graphite-300">A two-dimensional cross-section with typical species values. Real stones are three-dimensional and individually proportioned.</p>
      </div>
    </div>
  );
}

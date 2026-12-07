"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { Price } from "@/components/ui/price";

export type ExplorerGem = { slug: string; name: string; species: string; colourHex: string; colourFamily: string; birthMonth: string | null; mohs: string | null; occasions: string[]; treatmentKind: string; count: number; minPriceMinor: number | null; shapes: string[]; applications: string[]; intro: string };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function GemExplorer({ gems }: { gems: ExplorerGem[] }) {
  const [colour, setColour] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [treatment, setTreatment] = useState<string | null>(null);
  const [everyday, setEveryday] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [shape, setShape] = useState<string | null>(null);
  const [application, setApplication] = useState<string | null>(null);
  const colours = [...new Set(gems.map((g) => g.colourFamily))];
  const occasions = [...new Set(gems.flatMap((g) => g.occasions))];
  const shapes = [...new Set(gems.flatMap((g) => g.shapes))].sort();
  const applications = [...new Set(gems.flatMap((g) => g.applications))].sort();
  const result = useMemo(() => gems.filter((g) =>
    (!colour || g.colourFamily === colour) && (!month || g.birthMonth === month) && (!occasion || g.occasions.includes(occasion)) &&
    (!treatment || g.treatmentKind === treatment) && (!everyday || parseFloat(g.mohs ?? "0") >= 7.5 || (g.mohs ?? "").startsWith("9")) &&
    (!maxPrice || (g.minPriceMinor !== null && g.minPriceMinor <= maxPrice * 100)) && (!shape || g.shapes.includes(shape)) && (!application || g.applications.includes(application))
  ), [gems, colour, month, occasion, treatment, everyday, maxPrice, shape, application]);
  const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => <button onClick={onClick} aria-pressed={on} className={clsx("chip", on ? "border-onyx bg-onyx text-ivory" : "border-ivory-300 hover:border-onyx")}>{children}</button>;
  const reset = () => { setColour(null); setMonth(null); setOccasion(null); setTreatment(null); setEveryday(false); setMaxPrice(null); setShape(null); setApplication(null); };
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-7 lg:col-span-4">
        <div><p className="label">Colour</p><div className="flex flex-wrap gap-2">{colours.map((c) => <Chip key={c} on={colour === c} onClick={() => setColour(colour === c ? null : c)}><span className="h-2.5 w-2.5 rotate-45" style={{ background: gems.find((g) => g.colourFamily === c)?.colourHex }} />{c}</Chip>)}</div></div>
        <div><p className="label">Birthstone</p><select className="input h-10" value={month ?? ""} onChange={(e) => setMonth(e.target.value || null)} aria-label="Birth month"><option value="">Any month</option>{MONTHS.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div><p className="label">Occasion</p><div className="flex flex-wrap gap-2">{occasions.map((o) => <Chip key={o} on={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>{o}</Chip>)}</div></div>
        <div><p className="label">Typical treatment</p><div className="flex flex-wrap gap-2">{["Commonly heated", "Commonly filled/oiled", "Usually untreated", "Varies"].map((t) => <Chip key={t} on={treatment === t} onClick={() => setTreatment(treatment === t ? null : t)}>{t}</Chip>)}</div></div>
        <div><p className="label">Shape available</p><div className="flex flex-wrap gap-2">{shapes.map((s) => <Chip key={s} on={shape === s} onClick={() => setShape(shape === s ? null : s)}>{s}</Chip>)}</div></div>
        <div><p className="label">Jewellery application</p><div className="flex flex-wrap gap-2">{applications.map((a) => <Chip key={a} on={application === a} onClick={() => setApplication(application === a ? null : a)}>{a}</Chip>)}</div></div>
        <div><p className="label">Pieces from (INR)</p><div className="flex flex-wrap gap-2">{[50000, 150000, 500000].map((p) => <Chip key={p} on={maxPrice === p} onClick={() => setMaxPrice(maxPrice === p ? null : p)}>under ₹{p.toLocaleString("en-IN")}</Chip>)}</div></div>
        <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={everyday} onChange={(e) => setEveryday(e.target.checked)} className="h-4 w-4 accent-onyx" />Suited to everyday rings (hardness 7.5+)</label>
        <p className="text-[12px] leading-relaxed text-graphite-500">Coloured gemstones listed here are natural unless a product states otherwise. Laboratory-grown material is always disclosed on the individual listing. For diamonds, see <Link href="/diamonds" className="underline">natural and laboratory-grown diamonds</Link>.</p>
        <button onClick={reset} className="text-[12px] font-semibold uppercase tracking-[0.18em] underline underline-offset-4">Reset</button>
      </div>
      <div className="lg:col-span-8">
        <p className="mb-6 text-[13px] text-graphite-500" aria-live="polite">{result.length} gemstone {result.length === 1 ? "family" : "families"}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {result.map((g) => (
            <Link key={g.slug} href={`/gemstones/${g.slug}`} className="group flex gap-5 border border-ivory-200 bg-white p-5 transition hover:border-onyx">
              <img src={`/media/gems/${g.slug}.svg`} alt="" className="h-28 w-24 shrink-0 object-cover" loading="lazy" />
              <div className="min-w-0">
                <p className="font-serif text-2xl group-hover:text-champagne-700">{g.name}</p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-graphite-500">{g.species} · Mohs {g.mohs}</p>
                <p className="mt-2 line-clamp-2 text-[13px] text-graphite-500">{g.intro}</p>
                <p className="mt-2 text-[12px]">{g.count ? <>{g.count} pieces · from <Price minor={g.minPriceMinor!} /></> : <span className="text-graphite-500">Available via sourcing</span>}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

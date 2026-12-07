"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { LazyInspector } from "@/components/three/lazy-inspector";
import { Price } from "@/components/ui/price";
import { ATELIER, DIMENSIONS, blockReason, describe, estimateMinor, gemColour, nearestValid, type Design, type Dimension } from "@/lib/atelier";
import { gemBySlug, meanRi } from "@/lib/gem-science";
import { saveDesign } from "@/app/actions/experience";

const LABEL: Record<Dimension, string> = { category: "Form", metal: "Metal", stone: "Centre stone", shape: "Shape", setting: "Setting", carat: "Size" };

export function AtelierConfigurator({ initial, rootId, signedIn }: { initial: Design; rootId?: string | null; signedIn: boolean }) {
  const [d, setD] = useState<Design>(initial);
  const [name, setName] = useState("My VEYRA design");
  const [saved, setSaved] = useState<{ id: string; version: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const metal = ATELIER.metal.find((m) => m.code === d.metal)!;
  const [notice, setNotice] = useState<string | null>(null);
  const choose = (dim: Dimension, code: string) => {
    const next = blockReason(d, dim, code) ? nearestValid(d, dim, code) : { ...d, [dim]: code };
    if (!next) return;
    const changed = DIMENSIONS.filter((k) => k !== dim && next[k] !== d[k]);
    setNotice(changed.length ? `To keep this design makeable we also changed: ${changed.map((k) => LABEL[k].toLowerCase()).join(", ")}. ${blockReason(d, dim, code) ?? ""}` : null);
    setD(next); setSaved(null);
  };
  const save = () => start(async () => { setError(null); const r = await saveDesign(d, name, saved?.id ?? rootId); if (r.ok) setSaved(r); else setError(r.error); });

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <div className="relative aspect-square overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#3a3833,#211f1c_70%)]" data-testid="atelier-stage">
          <LazyInspector key={`${d.stone}-${d.shape}`} colour={gemColour(d.stone)} ior={meanRi(gemBySlug(d.stone)!)} cut={d.shape === "CABOCHON" ? "cabochon" : d.shape === "EMERALD" || d.shape === "CUSHION" ? "step" : "brilliant"} metal={d.category === "RING" ? metal.colour : undefined} label={`Generic 3D preview of ${describe(d)}`} />
          <p className="pointer-events-none absolute left-4 top-4 text-[10px] uppercase tracking-[0.2em] text-porcelain/50">Generic preview · not a render of the finished piece</p>
        </div>
        <p className="mt-4 text-[14px] text-porcelain/70" data-testid="atelier-summary">{describe(d)}</p>
      </div>
      <div>
        {DIMENSIONS.map((dim) => (
          <fieldset key={dim} className="border-b border-porcelain/10 py-4">
            <legend className="text-[11px] uppercase tracking-[0.2em] text-porcelain/50">{LABEL[dim]}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {(ATELIER[dim] as readonly { code: string; label: string }[]).map((o) => {
                const reason = blockReason(d, dim, o.code);
                const impossible = reason ? !nearestValid(d, dim, o.code) : false;
                return (
                  <button key={o.code} type="button" onClick={() => choose(dim, o.code)} disabled={impossible} title={reason ? (impossible ? reason : `Also adjusts other choices: ${reason}`) : undefined} aria-pressed={d[dim] === o.code} data-testid={`opt-${dim}-${o.code}`}
                    className={clsx("border px-3 py-2 text-[13px] transition-colors", d[dim] === o.code ? "border-champagne bg-champagne/15 text-porcelain" : impossible ? "cursor-not-allowed border-porcelain/10 text-porcelain/25 line-through" : reason ? "border-dashed border-porcelain/25 text-porcelain/60 hover:border-porcelain" : "border-porcelain/25 text-porcelain/80 hover:border-porcelain")}>
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        {notice && <p className="mt-4 text-[13px] text-champagne" role="status" data-testid="atelier-notice">{notice}</p>}
        <p className="mt-4 text-[12px] text-porcelain/50">Options with a dashed border need other choices to change; crossed-out options cannot be made in this form. Only combinations the workshop can make are offered.</p>
        <div className="mt-6 flex items-baseline justify-between">
          <span className="text-[12px] uppercase tracking-[0.18em] text-porcelain/50">Indicative guide</span>
          <span className="font-serif text-3xl" data-testid="atelier-estimate"><Price minor={estimateMinor(d)} /></span>
        </div>
        <p className="mt-1 text-[11px] text-porcelain/40">A guide from the atelier price table, not a quotation. Stone quality, availability and metal prices change the final figure.</p>
        {signedIn ? (
          <div className="mt-6 space-y-3">
            <label className="block text-[12px] text-porcelain/60">Design name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1 w-full border border-porcelain/20 bg-transparent px-3 py-2 text-porcelain" /></label>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={save} disabled={pending} className="btn-gold" data-testid="atelier-save">{pending ? "Saving…" : saved ? "Save as new version" : "Save design"}</button>
              <Link href="/account/designs" className="btn-outline-light">My designs</Link>
            </div>
            {saved && <p className="text-[13px] text-champagne" role="status" data-testid="atelier-saved">Saved as version {saved.version}. Request a quotation from My designs when you&apos;re ready.</p>}
            {error && <p className="text-[13px] text-red-300" role="alert">{error}</p>}
          </div>
        ) : (
          <p className="mt-6 text-[14px] text-porcelain/70"><Link href="/account/login?next=/atelier" className="underline">Sign in</Link> to save versions of this design and request a quotation.</p>
        )}
      </div>
    </div>
  );
}

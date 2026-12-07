"use client";
import { useEffect, useRef, useState } from "react";

const CHAPTERS = [
  { t: "Earth", d: "Gem crystals grow over geological time — from fluids in the crust, in metamorphic rock, or carried up from the mantle. Most are found in rock or in gravels that rivers have sorted over millennia." },
  { t: "Rough", d: "A rough crystal often looks unremarkable. Its colour may be zoned, its surface frosted, its inclusions hidden. The cutter studies it under light and magnification before deciding anything." },
  { t: "Selection", d: "Stones are assessed for colour, clarity and how they will behave once cut. Treatment status is recorded and disclosed. Many rough crystals are rejected at this stage." },
  { t: "Cutting", d: "Facets are planned so that light entering the crown reflects inside the stone and returns to the eye. Proportions decide whether light comes back or leaks out through the pavilion." },
  { t: "Setting", d: "Metal is shaped around the stone — claws, bezel or halo — to hold it securely while letting light reach it. Softer stones receive more protective settings." },
  { t: "Extraordinary", d: "Polished, inspected against its specification and documented honestly: a finished piece, with a passport and aftercare that follow it for life." },
];

function Stage({ step }: { step: number }) {
  const c = "#34443b";
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden>
      <defs><radialGradient id="g-earth" cx="50%" cy="40%"><stop offset="0%" stopColor="#4a5a4f" /><stop offset="100%" stopColor="#171816" /></radialGradient></defs>
      <circle cx="150" cy="150" r="140" fill="url(#g-earth)" opacity={step === 0 ? 1 : 0.15} style={{ transition: "opacity 1s" }} />
      {/* rough crystal */}
      <polygon points="150,70 200,120 185,210 115,215 98,125" fill="#5d6f64" stroke="#d8d0c3" strokeOpacity="0.4" opacity={step >= 1 && step <= 2 ? 1 : step === 0 ? 0.35 : 0} style={{ transition: "opacity 1s, transform 1s", transformOrigin: "150px 150px", transform: step === 2 ? "scale(1.12)" : "scale(1)" }} />
      {step === 2 && <circle cx="150" cy="150" r="96" fill="none" stroke="#b4a48a" strokeDasharray="4 6" />}
      {/* faceted */}
      <g opacity={step >= 3 ? 1 : 0} style={{ transition: "opacity 1s" }}>
        <polygon points="150,240 80,140 105,105 195,105 220,140" fill={c} stroke="#f1eee7" strokeOpacity="0.6" />
        <polyline points="80,140 220,140 M105,105 150,140 195,105 M150,140 150,240" fill="none" stroke="#f1eee7" strokeOpacity="0.35" />
      </g>
      {/* setting */}
      <g opacity={step >= 4 ? 1 : 0} style={{ transition: "opacity 1s" }}>
        <path d="M96 150 L86 108 M204 150 L214 108 M130 110 L126 96 M170 110 L174 96" stroke="#b4a48a" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="150" cy="262" rx="70" ry="14" fill="none" stroke="#b4a48a" strokeWidth="9" />
      </g>
      {step >= 5 && [[70, 70], [235, 80], [240, 210], [60, 220]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 8} L${x} ${y + 8} M${x - 8} ${y} L${x + 8} ${y}`} stroke="#f1eee7" strokeOpacity="0.8" />)}
    </svg>
  );
}

/** Scroll narrative: the stage follows the chapter in view. Without motion preferences it degrades to a readable list. */
export function EarthNarrative() {
  const [step, setStep] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.i))), { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);
  return (
    <section className="world-universe" aria-label="From Earth to Extraordinary">
      <div className="container-luxe grid gap-10 md:grid-cols-2">
        <div className="sticky top-[90px] hidden h-[calc(100vh-120px)] items-center md:flex"><div className="aspect-square w-full max-w-[460px]"><Stage step={step} /></div></div>
        <div>
          {CHAPTERS.map((c, i) => (
            <article key={c.t} ref={(el) => { refs.current[i] = el; }} data-i={i} className="flex min-h-[70vh] flex-col justify-center py-16">
              <div className="mb-6 aspect-square w-40 md:hidden"><Stage step={i} /></div>
              <p className="font-serif text-sm text-champagne">0{i + 1} / 0{CHAPTERS.length}</p>
              <h2 className={`display mt-3 text-5xl transition-opacity duration-700 md:text-6xl ${step === i ? "opacity-100" : "md:opacity-40"}`}>{c.t}</h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-porcelain/70">{c.d}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

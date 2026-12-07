import { Breadcrumbs, Eyebrow } from "@/components/ui/primitives";

export function PageHero({ eyebrow, title, intro, image, crumbs, children }: { eyebrow: string; title: React.ReactNode; intro?: React.ReactNode; image?: string; crumbs?: { label: string; href?: string }[]; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-onyx text-ivory">
      {image && <img src={image} alt="" aria-hidden fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-55" />}
      <div className="absolute inset-0 bg-gradient-to-r from-onyx via-onyx/75 to-onyx/10" />
      <div className="container-luxe relative py-20 md:py-28">
        {crumbs && <div className="[&_a]:text-ivory/60 [&_span]:text-ivory/60 [&_[aria-current]]:text-ivory mb-10"><Breadcrumbs items={crumbs} /></div>}
        <Eyebrow light>{eyebrow}</Eyebrow>
        <h1 className="display mt-4 max-w-3xl text-5xl md:text-7xl">{title}</h1>
        {intro && <div className="mt-6 max-w-xl text-[15.5px] leading-relaxed text-ivory/75">{intro}</div>}
        {children}
      </div>
    </section>
  );
}

export function Steps({ steps }: { steps: [string, string][] }) {
  return (
    <ol className="grid gap-px overflow-hidden border border-ivory-200 bg-ivory-200 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(([t, d], i) => (
        <li key={t} className="bg-ivory-50 p-7">
          <p className="font-serif text-4xl text-champagne-700">{String(i + 1).padStart(2, "0")}</p>
          <h3 className="mt-4 font-serif text-2xl">{t}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-graphite-500">{d}</p>
        </li>
      ))}
    </ol>
  );
}

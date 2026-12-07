import Link from "next/link";
import clsx from "clsx";

export function Eyebrow({ children, className, light }: { children: React.ReactNode; className?: string; light?: boolean }) {
  return <p className={clsx("eyebrow", light ? "text-champagne" : "text-champagne-700", className)}>{children}</p>;
}

export function SectionHeading({ eyebrow, title, intro, align = "left", light, action }: { eyebrow?: string; title: React.ReactNode; intro?: React.ReactNode; align?: "left" | "center"; light?: boolean; action?: { label: string; href: string } }) {
  return (
    <div className={clsx("mb-10 md:mb-14 flex flex-col gap-4", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between")}>
      <div className={clsx("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}
        <h2 className={clsx("mt-3 text-4xl md:text-5xl", light ? "text-ivory" : "text-onyx")}>{title}</h2>
        {intro && <p className={clsx("mt-4 text-[15px] leading-relaxed", light ? "text-ivory/70" : "text-graphite-500")}>{intro}</p>}
      </div>
      {action && <Link href={action.href} className={clsx("link-underline shrink-0 text-[12px] font-semibold uppercase tracking-[0.2em]", light ? "text-ivory" : "text-onyx")}>{action.label} →</Link>}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, item: it.href })) };
  return (
    <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.18em] text-graphite-500">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {it.href ? <Link href={it.href} className="hover:text-onyx">{it.label}</Link> : <span className="text-onyx" aria-current="page">{it.label}</span>}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </nav>
  );
}

export function DemoNotice({ className }: { className?: string }) {
  return (
    <div className={clsx("border border-champagne/50 bg-champagne-200/30 px-4 py-3 text-[12px] leading-relaxed text-graphite", className)} role="note">
      <strong className="font-semibold">Demonstration product.</strong> This listing uses fictional, illustrative data and rendered imagery for development review. It is not real inventory and its specifications have not been independently verified.
    </div>
  );
}

export function StatusPill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "gold" }) {
  const tones = { neutral: "border-graphite-300 text-graphite-600", good: "border-success/40 text-success bg-success/5", warn: "border-champagne-700/50 text-champagne-700 bg-champagne-200/30", bad: "border-danger/40 text-danger bg-danger/5", gold: "border-champagne text-onyx bg-champagne-200/50" };
  return <span className={clsx("chip whitespace-nowrap", tones[tone])}>{children}</span>;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: { label: string; href: string } }) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-ivory-300 px-6 py-20 text-center">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden className="mb-5 text-champagne"><path d="M20 3l8 9-8 25-8-25 8-9zM12 12h16" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
      <h3 className="text-2xl">{title}</h3>
      {body && <p className="mt-2 max-w-md text-[14px] text-graphite-500">{body}</p>}
      {action && <Link href={action.href} className="btn-outline mt-6">{action.label}</Link>}
    </div>
  );
}

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pagination">
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <Link key={p} href={makeHref(p)} aria-current={p === page ? "page" : undefined} className={clsx("grid h-10 w-10 place-items-center border text-[13px]", p === page ? "border-onyx bg-onyx text-ivory" : "border-ivory-300 hover:border-onyx")}>{p}</Link>
      ))}
    </nav>
  );
}

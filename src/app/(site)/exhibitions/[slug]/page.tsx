import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Breadcrumbs } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ExhibitionPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await prisma.exhibition.findFirst({ where: { slug: (await params).slug, published: true }, include: { items: { orderBy: { sortOrder: "asc" }, include: { product: { include: { media: { take: 1, orderBy: { sortOrder: "asc" } } } } } } } });
  if (!e) notFound();
  return (
    <div className="world-universe">
      <div className="container-luxe py-12">
        <div className="[&_a]:text-porcelain/60 [&_span]:text-porcelain/60 [&_[aria-current]]:text-porcelain"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Exhibitions", href: "/exhibitions" }, { label: e.title }]} /></div>
        {e.isDemo && <p className="mt-10 inline-block border border-champagne/40 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-champagne">Demonstration exhibition</p>}
        <h1 className="display mt-6 text-5xl md:text-7xl">{e.title}</h1>
        {e.subtitle && <p className="mt-2 text-porcelain/60">{e.subtitle}</p>}
        <p className="mt-6 max-w-2xl text-porcelain/70">{e.intro}</p>
        <div className="no-scrollbar mt-14 flex snap-x snap-mandatory gap-8 overflow-x-auto pb-8">
          {e.items.map((it, i) => (
            <figure key={it.id} className="w-[80vw] shrink-0 snap-center md:w-[440px]">
              <div className="aspect-[4/5] bg-obsidian">{it.product?.media[0] && <img src={it.product.media[0].url} alt={it.product.media[0].alt ?? it.title} loading={i ? "lazy" : "eager"} className="h-full w-full object-cover" />}</div>
              <figcaption className="mt-4"><p className="font-serif text-2xl">{it.title}</p><p className="mt-1 text-[14px] text-porcelain/60">{it.body}</p>{it.product && <Link href={`/product/${it.product.slug}`} className="mt-3 inline-block text-[11px] uppercase tracking-[0.2em] link-underline">View piece →</Link>}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

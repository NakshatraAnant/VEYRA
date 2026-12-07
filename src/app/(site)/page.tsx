import Link from "next/link";
import { prisma } from "@/lib/db";
import { productsByFlag } from "@/lib/catalog";
import { wishlistProductIds } from "@/lib/cart";
import { HeroVisual } from "@/components/three/hero-visual";
import { CinematicIntro } from "@/components/home/intro";
import { ProductCard } from "@/components/product/product-card";
import { Eyebrow, SectionHeading } from "@/components/ui/primitives";
import { ParallaxImage, Reveal } from "@/components/site/motion";
import { SoundToggle } from "@/components/site/sound-toggle";
import { GemIcon, ShieldIcon, TruckIcon, ChatIcon } from "@/components/site/icons";
import { BRAND } from "@/lib/site";
import { GEM_SCIENCE } from "@/lib/gem-science";

export const dynamic = "force-dynamic";

const TILES = [
  { label: "Rings", href: "/jewellery/rings", img: "/media/categories/rings.svg" },
  { label: "Engagement", href: "/engagement-bridal", img: "/media/categories/engagement-rings.svg" },
  { label: "Earrings", href: "/jewellery/earrings", img: "/media/categories/earrings.svg" },
  { label: "Necklaces", href: "/jewellery/necklaces", img: "/media/categories/necklaces.svg" },
  { label: "Loose Gemstones", href: "/gemstones/loose", img: "/media/categories/loose-gemstones.svg" },
  { label: "Diamonds", href: "/diamonds", img: "/media/categories/loose-diamonds.svg" },
];

const WORLDS = [
  { name: "The Gallery", tone: "world-gallery", eyebrow: "Commerce", body: "Jewellery, loose gemstones and diamonds, each with its disclosures in full.", href: "/jewellery", cta: "Enter the Gallery" },
  { name: "The Gemstone Universe", tone: "world-universe", eyebrow: "Discovery", body: "Turn gemstones in light, compare their physics and learn how each one behaves.", href: "/gemstones/universe", cta: "Enter the Universe" },
  { name: "The Atelier", tone: "world-atelier", eyebrow: "Creation", body: "Design a piece in 3D from combinations our workshop can actually make, then request a quotation.", href: "/atelier", cta: "Enter the Atelier" },
];

const JOURNEY = [
  ["Earth", "Most gemstones crystallise over geological time, deep in the crust or mantle."],
  ["Selection", "Each stone is assessed for colour, clarity and character, and its treatment status is recorded."],
  ["Cutting", "Proportions are planned to return light through the crown rather than leak it out of the pavilion."],
  ["Setting", "Metal is shaped around the stone so it is held securely and the light still reaches it."],
  ["Extraordinary", "A finished piece, documented honestly and backed by aftercare."],
] as const;

export default async function HomePage() {
  const [blocks, featured, newIn, highJ, articles, wishlist] = await Promise.all([
    prisma.contentBlock.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    productsByFlag("featured", 8),
    productsByFlag("newArrival", 4),
    productsByFlag("highJewellery", 3),
    prisma.journalArticle.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 3, include: { category: true } }),
    wishlistProductIds(),
  ]);
  const hero = blocks.find((b) => b.placement === "HOME_HERO");
  const [secondaryLabel, secondaryHref] = (hero?.body ?? "Discover Gemstones|/gemstones").split("|");
  const editorial = blocks.filter((b) => b.placement === "HOME_EDITORIAL");
  const promo = blocks.find((b) => b.placement === "HOME_PROMO");
  const gems = Object.values(GEM_SCIENCE);

  return (
    <>
      <CinematicIntro />

      {/* 1 ── Hero */}
      <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-obsidian text-porcelain md:items-center">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_40%,#2e3b33_0%,#171816_62%)]" />
        <div className="absolute inset-0 -z-10 md:left-[35%]"><HeroVisual fallback="/media/home/hero-fallback.svg" /></div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent md:bg-gradient-to-r md:from-obsidian md:via-obsidian/60 md:to-transparent" />
        <div className="container-luxe pb-20 pt-40 md:pb-0 md:pt-[124px]">
          <div className="max-w-2xl">
            <p className="eyebrow text-champagne animate-fade-up">{BRAND.descriptor}</p>
            <h1 className="display mt-6 text-[56px] sm:text-7xl lg:text-[104px] animate-fade-up [animation-delay:120ms]">{hero?.title ?? "The Art of the Extraordinary."}</h1>
            <p className="mt-7 max-w-md text-[16px] leading-relaxed text-porcelain/75 animate-fade-up [animation-delay:240ms]">{hero?.subtitle ?? BRAND.philosophy}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row animate-fade-up [animation-delay:360ms]">
              <Link href={hero?.ctaHref ?? "/jewellery"} className="btn-gold">{hero?.ctaLabel ?? "Explore the Collections"}</Link>
              <Link href={secondaryHref} className="btn-outline-light">{secondaryLabel}</Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-8 right-6 hidden text-porcelain/60 md:block"><SoundToggle /></div>
        <div className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-porcelain/50 md:flex"><span>Scroll</span><span className="h-10 w-px bg-gradient-to-b from-champagne to-transparent" /></div>
      </section>

      {/* 2 ── Three worlds */}
      <section className="bg-porcelain">
        <div className="container-luxe py-20 md:py-28">
          <SectionHeading align="center" eyebrow="Three worlds, one house" title={<>Shop, discover, <em className="text-forest">create</em></>} intro="Move freely between them — your bag, wishlist and saved designs follow you." />
          <div className="grid gap-4 md:grid-cols-3">
            {WORLDS.map((w, i) => (
              <Reveal key={w.name} delay={i * 0.06}>
                <Link href={w.href} className={`${w.tone} group flex min-h-[340px] flex-col justify-between p-8 transition-transform duration-700 hover:-translate-y-1`}>
                  <p className="eyebrow opacity-70">{w.eyebrow}</p>
                  <div>
                    <h3 className="font-serif text-4xl leading-tight">{w.name}</h3>
                    <p className="mt-3 text-[14px] leading-relaxed opacity-75">{w.body}</p>
                    <span className="mt-6 inline-block text-[11px] uppercase tracking-[0.2em] link-underline">{w.cta} →</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3 ── Collections */}
      <section className="container-luxe py-20 md:py-28">
        <SectionHeading eyebrow="The Collections" title={<>Jewellery &amp; gemstones,<br className="hidden md:block" /> <em className="text-forest">chosen with intent</em></>} action={{ label: "All jewellery", href: "/jewellery" }} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {TILES.map((t, i) => (
            <Reveal key={t.href} delay={i * 0.05}>
              <Link href={t.href} className="group relative block aspect-[4/5] overflow-hidden bg-stone md:aspect-[5/6]">
                <img src={t.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[1.4s] ease-(--ease-luxe) group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/75 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-porcelain md:p-7">
                  <h3 className="font-serif text-2xl md:text-4xl">{t.label}</h3>
                  <span className="hidden text-[11px] uppercase tracking-[0.2em] opacity-0 transition-opacity group-hover:opacity-100 md:block">Discover →</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4 ── Featured */}
      <section className="bg-charcoal py-20 text-porcelain md:py-28">
        <div className="container-luxe">
          <SectionHeading light eyebrow="New & Featured" title="Pieces of the moment" intro="A rotating edit of the house's current highlights." action={{ label: "View all", href: "/new-featured" }} />
        </div>
        <div className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 sm:px-8 lg:px-12 xl:px-[max(3rem,calc((100vw-1440px)/2+3rem))]">
          {featured.map((p) => <div key={p.id} className="w-[72vw] shrink-0 snap-start sm:w-[44vw] md:w-[30vw] lg:w-[23vw] xl:w-[300px]"><ProductCard p={p} wished={wishlist.includes(p.id)} tone="dark" /></div>)}
        </div>
      </section>

      {/* 5 ── Gemstone Universe */}
      <section className="world-universe relative overflow-hidden py-20 md:py-28">
        <div className="container-luxe grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <Eyebrow light>The Gemstone Universe</Eyebrow>
            <h2 className="display mt-4 text-5xl md:text-6xl">Fifteen gemstones, <em className="text-champagne">in their own light</em></h2>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-porcelain/70">Rotate each stone, read its refractive index, hardness and dispersion, compare two side by side, and go straight to the pieces we offer in it. Every stone you inspect joins your digital Discovery Passport — a record of learning, not ownership.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Link href="/gemstones/universe" className="btn-gold">Enter the Universe</Link><Link href="/gemstones/birthstones" className="btn-outline-light">Birthstone constellation</Link></div>
          </Reveal>
          <div className="grid grid-cols-5 gap-4" aria-hidden>
            {gems.map((g, i) => (
              <span key={g.slug} className="aspect-square rotate-45 border border-porcelain/15" style={{ background: `linear-gradient(135deg, ${g.colour}33, ${g.colour} 55%, #0008)`, animation: `fade-up 0.9s var(--ease-luxe) ${i * 40}ms both` }} />
            ))}
          </div>
        </div>
      </section>

      {/* 6 ── Science of Light */}
      <section className="surface-stone py-20 md:py-28">
        <div className="container-luxe grid items-center gap-12 md:grid-cols-[1.1fr_1fr]">
          <svg viewBox="0 0 400 260" className="w-full" role="img" aria-label="Diagram: a ray of light refracting into a gemstone and reflecting internally">
            <polygon points="200,240 60,90 110,40 290,40 340,90" fill="#f1eee7" stroke="#34443b" strokeWidth="1.5" />
            <line x1="20" y1="0" x2="170" y2="40" stroke="#b4a48a" strokeWidth="2.5" />
            <polyline points="170,40 215,165 285,95 250,40" fill="none" stroke="#252722" strokeWidth="2" />
            {["#c43c3c", "#d9a33b", "#3f8f5a", "#3b63b5"].map((c, i) => <line key={c} x1="250" y1="40" x2={280 + i * 22} y2="0" stroke={c} strokeWidth="2" />)}
          </svg>
          <Reveal>
            <Eyebrow>Science of Light</Eyebrow>
            <h2 className="display mt-4 text-5xl md:text-6xl">Why a gemstone sparkles</h2>
            <p className="mt-6 text-[15px] leading-relaxed text-graphite-500">Change the stone and the angle of the light, and watch refraction, total internal reflection and dispersion happen, calculated from each gem&apos;s measured refractive index.</p>
            <Link href="/gemstones/light" className="btn-primary mt-9">Open the light studio</Link>
          </Reveal>
        </div>
      </section>

      {/* 7 ── Atelier & services (CMS editorial) */}
      <section className="world-atelier">
        <div className="container-luxe grid items-center gap-12 py-20 md:grid-cols-2 md:py-28">
          <Reveal>
            <Eyebrow light>The Atelier</Eyebrow>
            <h2 className="display mt-4 text-5xl md:text-6xl">Design it. <em className="text-champagne">We make it.</em></h2>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-porcelain/70">Choose a form, metal, centre stone and setting in 3D. Only combinations our workshop can actually make are offered. Save each version, then send it to the atelier for a formal quotation.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Link href="/atelier" className="btn-gold">Design in 3D</Link><Link href="/bespoke" className="btn-outline-light">Begin a commission</Link></div>
          </Reveal>
          <div className="relative aspect-[6/7] overflow-hidden bg-obsidian"><ParallaxImage src="/media/home/atelier.svg" alt="Illustrative artwork of a sapphire brooch" className="absolute inset-0 h-full w-full object-cover" /><span className="absolute bottom-3 left-3 bg-obsidian/70 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-porcelain/80">Illustrative</span></div>
        </div>
      </section>
      <section className="bg-ivory-100">
        {editorial.filter((b) => b.ctaHref !== "/bespoke").map((b, i) => (
          <div key={b.id} className="container-luxe grid items-center gap-10 py-16 md:grid-cols-2 md:gap-20 md:py-20">
            <div className={`relative aspect-[6/7] overflow-hidden bg-stone ${i % 2 ? "md:order-2" : ""}`}>{b.image && <ParallaxImage src={b.image} alt={b.title} className="absolute inset-0 h-full w-full object-cover" />}</div>
            <Reveal className="max-w-lg">
              <Eyebrow>{b.subtitle}</Eyebrow>
              <h2 className="display mt-4 text-5xl md:text-6xl">{b.title}</h2>
              <p className="mt-6 text-[16px] leading-relaxed text-graphite-500">{b.body}</p>
              {b.ctaHref && <Link href={b.ctaHref} className="btn-primary mt-9">{b.ctaLabel}</Link>}
            </Reveal>
          </div>
        ))}
      </section>

      {/* 8 ── From Earth to Extraordinary */}
      <section className="container-luxe py-20 md:py-28">
        <SectionHeading eyebrow="From Earth to Extraordinary" title="The journey of a gemstone" action={{ label: "Follow the full journey", href: "/craftsmanship" }} />
        <ol className="grid gap-6 md:grid-cols-5">
          {JOURNEY.map(([t, d], i) => (
            <li key={t} className="border-t border-charcoal/20 pt-5">
              <span className="font-serif text-sm text-champagne-700">0{i + 1}</span>
              <h3 className="mt-2 font-serif text-2xl">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-graphite-500">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 9 ── High Jewellery */}
      {promo && (
        <section className="relative isolate overflow-hidden bg-forest text-porcelain">
          {promo.image && <ParallaxImage src={promo.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest via-forest/75 to-transparent" />
          <div className="container-luxe py-28 md:py-36">
            <Reveal className="max-w-xl">
              <Eyebrow light>{promo.subtitle}</Eyebrow>
              <h2 className="display mt-4 text-6xl md:text-8xl">{promo.title}</h2>
              <p className="mt-6 text-[16px] leading-relaxed text-porcelain/75">{promo.body}</p>
              <div className="mt-10 flex flex-wrap gap-3"><Link href="/high-jewellery/theatre" className="btn-gold">Enter the Theatre</Link><Link href={promo.ctaHref ?? "/high-jewellery"} className="btn-outline-light">{promo.ctaLabel}</Link></div>
            </Reveal>
            {highJ.length > 0 && <p className="mt-10 text-[12px] uppercase tracking-[0.2em] text-porcelain/60">{highJ.map((p) => p.name).join(" · ")}</p>}
          </div>
        </section>
      )}

      {/* 10 ── New in */}
      <section className="container-luxe py-20 md:py-28">
        <SectionHeading eyebrow="Just arrived" title="New to the house" action={{ label: "Shop new", href: "/new-featured?tab=new" }} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">{newIn.map((p) => <ProductCard key={p.id} p={p} wished={wishlist.includes(p.id)} />)}</div>
      </section>

      {/* 11 ── Trust & ownership */}
      <section className="border-y border-stone/70 bg-ivory-50">
        <div className="container-luxe py-16">
          <p className="eyebrow mb-10 text-forest">Trust &amp; ownership</p>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [GemIcon, "Disclosure first", "Natural or laboratory-grown, treated or untreated — always stated, with its basis.", "/standards"],
              [ShieldIcon, "VEYRA Passport", "Every delivered piece has a digital passport with its specification, documents and service history.", "/standards#verified"],
              [TruckIcon, "Insured delivery", "Every order travels fully insured across India, signature on delivery.", "/policies/shipping"],
              [ChatIcon, "Aftercare for life", "Cleaning, inspection, resizing and restoration requests from your account.", "/account/documents"],
            ].map(([Icon, t, d, h]) => {
              const I = Icon as () => React.ReactElement;
              return (
                <Link key={t as string} href={h as string} className="group">
                  <span className="text-forest"><I /></span>
                  <h3 className="mt-4 font-serif text-2xl group-hover:text-forest">{t as string}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-graphite-500">{d as string}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12 ── Private Client */}
      <section className="bg-porcelain">
        <div className="container-luxe grid items-center gap-10 py-20 md:grid-cols-[1fr_1.2fr] md:py-28">
          <Reveal>
            <Eyebrow>VEYRA Private Client</Eyebrow>
            <h2 className="display mt-4 text-5xl md:text-6xl">Discover. Privé. Maison.</h2>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-graphite-500">Recognition grows from what you learn, design and collect — not from points to spend. The criteria are published, nothing expires, and there are no countdowns.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Link href="/private-client" className="btn-primary">How membership works</Link><Link href="/account/life" className="btn-outline">Your VEYRA Life</Link></div>
          </Reveal>
          <div className="grid gap-3 sm:grid-cols-3">
            {[["Discover", "Every account", "world-gallery"], ["Privé", "By experience or collection", "surface-stone"], ["Maison", "By invitation", "world-universe"]].map(([n, d, c]) => (
              <div key={n} className={`${c} flex min-h-[200px] flex-col justify-end p-6`}><p className="font-serif text-3xl">{n}</p><p className="mt-1 text-[12px] uppercase tracking-[0.16em] opacity-70">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* 13 ── Journal & Concierge */}
      <section className="container-luxe py-20 md:py-28">
        <SectionHeading eyebrow="VEYRA Journal" title="Knowledge, shared" action={{ label: "Read the Journal", href: "/journal" }} />
        <div className="grid gap-10 md:grid-cols-3">
          {articles.map((a) => (
            <Link key={a.id} href={`/journal/${a.slug}`} className="group">
              <div className="aspect-[16/10] overflow-hidden bg-stone">{a.coverImage && <img src={a.coverImage} alt="" loading="lazy" className="h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105" />}</div>
              <p className="eyebrow mt-5 text-forest">{a.category.name}</p>
              <h3 className="mt-2 font-serif text-2xl leading-snug group-hover:text-forest">{a.title}</h3>
              <p className="mt-2 text-[14px] text-graphite-500">{a.excerpt}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="grain bg-obsidian text-porcelain">
        <div className="container-luxe flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center">
          <div>
            <Eyebrow light>VEYRA Concierge</Eyebrow>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">A conversation, before a decision.</h2>
          </div>
          <div className="flex flex-wrap gap-3"><Link href="/concierge/appointment" className="btn-gold">Book a consultation</Link><Link href="/discover" className="btn-outline-light">Describe what you&apos;re looking for</Link></div>
        </div>
      </section>
    </>
  );
}

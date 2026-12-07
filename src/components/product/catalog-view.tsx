import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { SaveSearch } from "./save-search";
import { facetsFor, listProducts, type Filters as F, type Scope, type FacetKey } from "@/lib/catalog";
import { wishlistProductIds } from "@/lib/cart";
import { Filters, type FacetGroup } from "./filters";
import { ProductGrid } from "./product-card";
import { Breadcrumbs, EmptyState, Eyebrow, Pagination } from "@/components/ui/primitives";
import { human } from "@/lib/status";
import { titleCase } from "@/lib/site";
import { Track } from "@/components/site/track";

const LABELS: Partial<Record<FacetKey, string>> = { category: "Category", metal: "Metal", metalColour: "Metal colour", gem: "Gemstone", shape: "Shape", colour: "Colour", origin: "Diamond type", treatment: "Treatment", form: "Cut style", grouping: "Grouping", size: "Ring size", style: "Style", occasion: "Occasion" };
const valueLabel = (k: FacetKey, v: string) => (k === "origin" ? (v === "LAB_GROWN" ? "Laboratory-grown" : "Natural") : k === "form" || k === "grouping" ? human(v) : k === "category" ? titleCase(v) : v);

export interface CatalogViewProps {
  scope: Scope;
  searchParams: F;
  basePath: string;
  eyebrow: string;
  title: string;
  description?: string | null;
  heroImage?: string | null;
  crumbs: { label: string; href?: string }[];
  facets: FacetKey[];
  toggles?: { key: string; label: string }[];
  ranges?: { min: string; max: string; label: string; step?: string }[];
  related?: { label: string; href: string }[];
  children?: React.ReactNode; // editorial content below the grid
  intro?: React.ReactNode;
}

export async function CatalogView(props: CatalogViewProps) {
  const [result, facets, wishlist, user] = await Promise.all([listProducts(props.scope, props.searchParams), facetsFor(props.scope), wishlistProductIds(), getCurrentUser()]);
  const groups: FacetGroup[] = props.facets.map((k) => ({ key: k, label: LABELS[k] ?? k, values: (facets[k] ?? []).map((v) => ({ value: v, label: valueLabel(k, v) })) }));
  const qs = (p: number) => { const u = new URLSearchParams(Object.entries(props.searchParams).filter(([, v]) => v) as [string, string][]); u.set("page", String(p)); return `${props.basePath}?${u}`; };
  return (
    <>
      {props.searchParams.q && <Track event="search" props={{ q: props.searchParams.q, results: result.total }} />}
      <section className="relative overflow-hidden bg-onyx text-ivory">
        {props.heroImage && <img src={props.heroImage} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-70" />}
        <div className="absolute inset-0 bg-gradient-to-r from-onyx via-onyx/70 to-transparent" />
        <div className="container-luxe relative py-16 md:py-24">
          <div className="[&_a]:text-ivory/60 [&_span]:text-ivory/60 [&_[aria-current]]:text-ivory"><Breadcrumbs items={props.crumbs} /></div>
          <Eyebrow light className="mt-10">{props.eyebrow}</Eyebrow>
          <h1 className="display mt-4 max-w-3xl text-5xl md:text-7xl">{props.title}</h1>
          {props.description && <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/75">{props.description}</p>}
        </div>
      </section>
      {props.intro}
      <section className="container-luxe py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <Filters groups={groups} total={result.total} priceMax={facets.priceMax} extraToggles={props.toggles} ranges={props.ranges} />
          </div>
          <div className="lg:col-span-9 lg:pt-[61px]">
            <div className="mb-4 flex justify-end"><Suspense fallback={null}><SaveSearch signedIn={!!user} title={typeof props.title === "string" ? props.title : props.eyebrow} /></Suspense></div>
            {result.items.length ? <ProductGrid items={result.items} wishlist={wishlist} /> : <EmptyState title="No pieces match these filters" body="Try removing a filter, or ask VEYRA Concierge — we can often source what you have in mind." action={{ label: "Request sourcing", href: "/sourcing" }} />}
            <Pagination page={result.page} pages={result.pages} makeHref={qs} />
          </div>
        </div>
      </section>
      {props.related && props.related.length > 0 && (
        <section className="border-t border-ivory-200 bg-ivory-100">
          <div className="container-luxe py-14">
            <Eyebrow>Continue exploring</Eyebrow>
            <div className="mt-6 flex flex-wrap gap-3">
              {props.related.map((r) => <Link key={r.href} href={r.href} className="chip border-ivory-300 bg-ivory-50 px-5 py-2.5 text-[13px] hover:border-onyx">{r.label}</Link>)}
            </div>
          </div>
        </section>
      )}
      {props.children}
    </>
  );
}

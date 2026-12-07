import type { Metadata } from "next";
import { AI_MODEL, aiConfigured } from "@/lib/ai/discover";
import { ColourSearch, DiscoverPanel } from "@/components/discovery/discover";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Discover", description: "Describe what you are looking for and see matching VEYRA pieces.", alternates: { canonical: "/discover" } };
export const dynamic = "force-dynamic";

export default function DiscoverPage() {
  return (
    <>
      <PageHero eyebrow="Discover" title="Describe it. We'll find it." intro="Tell us about the piece, the person or the occasion. Your words are turned into catalogue filters, and only pieces we actually offer are shown." crumbs={[{ label: "Home", href: "/" }, { label: "Discover" }]} />
      <section className="container-luxe py-14"><DiscoverPanel aiConfigured={aiConfigured()} model={AI_MODEL} /></section>
      <section className="surface-stone"><div className="container-luxe grid gap-10 py-14 md:grid-cols-2">
        <div><h2 className="font-serif text-3xl">Search by colour</h2><p className="mt-2 text-[14px] text-graphite-600">Have a photo of a colour you love? Match it to gemstone families.</p><div className="mt-5"><ColourSearch /></div></div>
        <div><h2 className="font-serif text-3xl">Virtual try-on</h2><p className="mt-2 text-[14px] text-graphite-600" data-testid="tryon-status">Not available yet. Realistic try-on needs product-specific 3D scans and a hand/ear tracking service, which are not in place. Until then, our concierge can share on-model photographs or arrange a video consultation.</p><a href="/concierge/appointment?purpose=Video%20consultation" className="btn-outline mt-5">Book a video consultation</a></div>
      </div></section>
    </>
  );
}

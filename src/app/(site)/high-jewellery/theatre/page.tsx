import type { Metadata } from "next";
import { productsByFlag } from "@/lib/catalog";
import { Theatre } from "@/components/story/theatre";
import { Breadcrumbs } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "High Jewellery Theatre", description: "VEYRA high jewellery, presented one piece at a time.", alternates: { canonical: "/high-jewellery/theatre" } };
export const dynamic = "force-dynamic";

export default async function TheatrePage() {
  const pieces = await productsByFlag("highJewellery", 12);
  return (
    <div className="bg-obsidian text-porcelain">
      <div className="container-luxe py-10">
        <div className="[&_a]:text-porcelain/60 [&_span]:text-porcelain/60 [&_[aria-current]]:text-porcelain"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "High Jewellery", href: "/high-jewellery" }, { label: "Theatre" }]} /></div>
        <h1 className="sr-only">High Jewellery Theatre</h1>
        <Theatre pieces={pieces} />
      </div>
    </div>
  );
}

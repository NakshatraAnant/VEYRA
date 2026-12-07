import type { Prisma } from "@prisma/client";
import { ActionForm, Check, F } from "./action-form";
import type { FormState } from "@/lib/validation";

type Full = Prisma.ProductGetPayload<{ include: { gemstones: true; diamond: true; supplierLinks: true } }>;

export function ProductForm({ action, p, categories, collections, suppliers, showCosts }: { action: (s: FormState, fd: FormData) => Promise<FormState>; p?: Full | null; categories: { id: string; name: string; kind: string }[]; collections: { id: string; name: string }[]; suppliers: { id: string; name: string }[]; showCosts: boolean }) {
  const g = p?.gemstones.find((x) => x.role !== "ACCENT");
  const d = p?.diamond;
  const s = p?.supplierLinks[0];
  const n = (v: unknown) => (v == null ? undefined : String(v));
  return (
    <ActionForm action={action} submit="Save product" testId="product-form">
      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 font-serif text-lg">Essentials</legend>
        <F label="Name" name="name" required defaultValue={p?.name} className="md:col-span-2" />
        <F label="SKU" name="sku" required defaultValue={p?.sku} hint="Uppercase, digits, dashes" />
        <F label="Slug" name="slug" required defaultValue={p?.slug} hint="lowercase-with-dashes" />
        <F label="Type" name="type" as="select" defaultValue={p?.type ?? "JEWELLERY"} options={[["JEWELLERY", "Jewellery"], ["LOOSE_GEMSTONE", "Loose gemstone"], ["LOOSE_DIAMOND", "Loose diamond"]]} />
        <F label="Category" name="categoryId" as="select" required defaultValue={p?.categoryId} options={[["", "Select…"], ...categories.map((c) => [c.id, `${c.name} (${c.kind.toLowerCase()})`] as [string, string])]} />
        <F label="Collection" name="collectionId" as="select" defaultValue={p?.collectionId ?? ""} options={[["", "None"], ...collections.map((c) => [c.id, c.name] as [string, string])]} />
        <F label="Fulfilment" name="fulfilment" as="select" defaultValue={p?.fulfilment ?? "READY_STOCK"} options={[["READY_STOCK", "Ready stock"], ["MADE_TO_ORDER", "Made to order"], ["SOURCED_ON_REQUEST", "Sourced on request"], ["ONE_OF_ONE", "One of one"]]} />
        <div className="grid grid-cols-2 gap-3"><F label="Dispatch min (days)" name="dispatchDaysMin" type="number" defaultValue={p?.dispatchDaysMin ?? 3} /><F label="Dispatch max" name="dispatchDaysMax" type="number" defaultValue={p?.dispatchDaysMax ?? 7} /></div>
        <F label="Short description" name="shortDescription" defaultValue={p?.shortDescription} className="md:col-span-3" />
        <F label="Description (Markdown)" name="description" as="textarea" rows={6} defaultValue={p?.description} className="md:col-span-3" />
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 font-serif text-lg">Pricing (INR, GST inclusive)</legend>
        <F label="Price" name="price" type="number" step="0.01" required defaultValue={n(p?.price)} />
        <F label="Compare-at price" name="compareAtPrice" type="number" step="0.01" defaultValue={n(p?.compareAtPrice)} />
        {showCosts ? <><F label="Cost price (internal)" name="costPrice" type="number" step="0.01" defaultValue={n(p?.costPrice)} /><F label="Manufacturing cost (internal)" name="manufacturingCost" type="number" step="0.01" defaultValue={n(p?.manufacturingCost)} /></> : <p className="text-[12px] text-graphite-500 md:col-span-2">Cost fields are hidden for your role.</p>}
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 font-serif text-lg">Metal & specification</legend>
        <F label="Metal" name="metalType" defaultValue={p?.metalType} placeholder="18K Gold" />
        <F label="Purity" name="metalPurity" defaultValue={p?.metalPurity} placeholder="750" />
        <F label="Colour" name="metalColour" defaultValue={p?.metalColour} placeholder="Yellow" />
        <F label="Metal weight (g)" name="metalWeightG" type="number" step="0.001" defaultValue={n(p?.metalWeightG)} />
        <F label="Style" name="style" defaultValue={p?.style} />
        <F label="Occasion" name="occasion" defaultValue={p?.occasion} />
        <F label="Ring sizes (US, comma separated)" name="ringSizes" defaultValue={p?.ringSizes} />
        <F label="Dimensions" name="dimensions" defaultValue={p?.dimensions} />
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 font-serif text-lg">Gemstone (centre or loose)</legend>
        <F label="Variety" name="gem.variety" defaultValue={g?.variety} placeholder="Sapphire" />
        <F label="Species" name="gem.species" defaultValue={g?.species} placeholder="Corundum" />
        <F label="Colour" name="gem.colour" defaultValue={g?.colour} />
        <F label="Shape" name="gem.shape" defaultValue={g?.shape} />
        <F label="Cut" name="gem.cut" defaultValue={g?.cut} />
        <F label="Form" name="gem.form" as="select" defaultValue={g?.form ?? "FACETED"} options={["FACETED", "CABOCHON", "CARVED", "BEAD"]} />
        <F label="Grouping" name="gem.grouping" as="select" defaultValue={g?.grouping ?? "SINGLE"} options={["SINGLE", "MATCHED_PAIR", "MATCHED_SET", "PARCEL"]} />
        <F label="Pieces" name="gem.pieces" type="number" defaultValue={g?.pieces ?? 1} />
        <F label="Carat weight" name="gem.caratWeight" type="number" step="0.001" defaultValue={n(g?.caratWeight)} />
        <F label="Dimensions (mm)" name="gem.dimensionsMm" defaultValue={g?.dimensionsMm} />
        <F label="Clarity" name="gem.clarity" defaultValue={g?.clarity} />
        <div className="flex items-end pb-2"><Check label="Laboratory-grown" name="gem.isLabGrown" defaultChecked={g?.isLabGrown} /></div>
        <F label="Treatment (disclosed)" name="gem.treatment" defaultValue={g?.treatment ?? "Not yet assessed"} />
        <F label="Treatment basis" name="gem.treatmentBasis" as="select" defaultValue={g?.treatmentBasis ?? "Not assessed"} options={["Independent laboratory report", "Internal inspection", "Seller disclosure", "Not assessed"]} />
        <F label="Origin" name="gem.origin" defaultValue={g?.origin} hint="Leave blank if unknown" />
        <F label="Origin basis" name="gem.originBasis" as="select" defaultValue={g?.originBasis ?? "Unknown"} options={["Laboratory opinion", "Seller estimate", "Unknown"]} />
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 font-serif text-lg">Diamond (if applicable)</legend>
        <F label="Origin" name="dia.origin" as="select" defaultValue={d?.origin ?? ""} options={[["", "—"], ["NATURAL", "Natural"], ["LAB_GROWN", "Laboratory-grown"]]} />
        <F label="Growth method" name="dia.growthMethod" defaultValue={d?.growthMethod} placeholder="CVD / HPHT" />
        <F label="Shape" name="dia.shape" defaultValue={d?.shape} />
        <F label="Carat" name="dia.caratWeight" type="number" step="0.001" defaultValue={n(d?.caratWeight)} />
        <F label="Colour grade" name="dia.colourGrade" defaultValue={d?.colourGrade} />
        <F label="Fancy colour" name="dia.fancyColour" defaultValue={d?.fancyColour} />
        <F label="Clarity" name="dia.clarityGrade" defaultValue={d?.clarityGrade} />
        <F label="Cut" name="dia.cutGrade" defaultValue={d?.cutGrade} />
        <F label="Polish" name="dia.polish" defaultValue={d?.polish} />
        <F label="Symmetry" name="dia.symmetry" defaultValue={d?.symmetry} />
        <F label="Fluorescence" name="dia.fluorescence" defaultValue={d?.fluorescence} />
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 font-serif text-lg">Supplier</legend>
        <F label="Supplier" name="supplierId" as="select" defaultValue={s?.supplierId ?? ""} options={[["", "None"], ...suppliers.map((x) => [x.id, x.name] as [string, string])]} />
        <F label="Supplier reference" name="supplierRef" defaultValue={s?.supplierRef} />
        <F label="Supplier lead time (days)" name="supplierLeadTime" type="number" defaultValue={s?.leadTimeDays} />
        {showCosts && <F label="Supplier cost (internal)" name="supplierCost" type="number" step="0.01" defaultValue={n(s?.costPrice)} />}
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 font-serif text-lg">Care, warranty & returns</legend>
        <F label="Care instructions" name="careInstructions" as="textarea" rows={3} defaultValue={p?.careInstructions} />
        <F label="Warranty" name="warranty" as="textarea" rows={3} defaultValue={p?.warranty} />
        <div className="space-y-3"><Check label="Returnable" name="returnable" defaultChecked={p?.returnable ?? true} /><F label="Return window (days)" name="returnWindowDays" type="number" defaultValue={p?.returnWindowDays ?? 15} /></div>
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 font-serif text-lg">SEO & merchandising</legend>
        <F label="SEO title" name="seoTitle" defaultValue={p?.seoTitle} />
        <F label="SEO description" name="seoDescription" defaultValue={p?.seoDescription} />
        <div className="flex flex-wrap gap-x-6 gap-y-2 md:col-span-2">
          <Check label="Featured" name="featured" defaultChecked={p?.featured} /><Check label="New arrival" name="newArrival" defaultChecked={p?.newArrival} /><Check label="High jewellery" name="highJewellery" defaultChecked={p?.highJewellery} />
          <Check label="Bridal" name="bridal" defaultChecked={p?.bridal} /><Check label="Men's" name="mens" defaultChecked={p?.mens} /><Check label="Personalisable" name="personalisable" defaultChecked={p?.personalisable} />
          <Check label="One of one" name="isOneOfOne" defaultChecked={p?.isOneOfOne} /><Check label="Demonstration product (not for sale)" name="isDemo" defaultChecked={p ? p.isDemo : false} />
        </div>
      </fieldset>
    </ActionForm>
  );
}

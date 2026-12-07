"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Price } from "@/components/ui/price";
import { compareProducts } from "@/app/actions/discovery";
import { COMPARE_KEY, readCompare } from "@/components/product/product-extras";

type Row = Awaited<ReturnType<typeof compareProducts>>[number];

export function CompareTable() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { compareProducts(readCompare()).then(setRows); }, []);
  const remove = (slug: string) => { const next = readCompare().filter((s) => s !== slug); localStorage.setItem(COMPARE_KEY, JSON.stringify(next)); setRows((r) => r?.filter((x) => x.slug !== slug) ?? null); };
  if (!rows) return <p className="text-graphite-500">Loading…</p>;
  if (!rows.length) return <p className="text-graphite-500" data-testid="compare-empty">Nothing to compare yet. Use &ldquo;Add to compare&rdquo; on up to four product pages.</p>;
  const fields: [string, (r: Row) => React.ReactNode][] = [["Price", (r) => <Price minor={r.priceMinor} />], ["Category", (r) => r.category], ["Metal", (r) => r.metal], ["Gemstones", (r) => r.gem], ["Treatment", (r) => r.treatment], ["Origin", (r) => r.origin], ["Fulfilment", (r) => r.fulfilment], ["Returns", (r) => r.returnable]];
  return (
    <div className="overflow-x-auto" data-testid="compare-table">
      <table className="w-full min-w-[640px] border-collapse text-[14px]">
        <thead><tr><th className="w-36" />{rows.map((r) => <th key={r.slug} className="p-3 text-left align-top font-normal"><Link href={`/product/${r.slug}`}><div className="aspect-square w-full max-w-[180px] bg-stone">{r.image && <img src={r.image} alt={r.name} className="h-full w-full object-cover" />}</div><p className="mt-2 font-serif text-lg">{r.name}</p></Link>{r.isDemo && <p className="text-[11px] text-graphite-500">Demonstration product</p>}<button onClick={() => remove(r.slug)} className="mt-1 text-[12px] underline">Remove</button></th>)}</tr></thead>
        <tbody>{fields.map(([k, f]) => <tr key={k} className="border-t border-stone"><th className="p-3 text-left font-normal text-graphite-500">{k}</th>{rows.map((r) => <td key={r.slug} className="p-3 align-top">{f(r)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

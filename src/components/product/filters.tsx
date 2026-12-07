"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import clsx from "clsx";
import { ChevronIcon, CloseIcon } from "@/components/site/icons";
import { track } from "@/lib/analytics";

export type FacetGroup = { key: string; label: string; values: { value: string; label: string }[] };

export function Filters({ groups, total, priceMax, extraToggles = [], ranges = [] }: { groups: FacetGroup[]; total: number; priceMax: number; extraToggles?: { key: string; label: string }[]; ranges?: { min: string; max: string; label: string; step?: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const selected = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const push = (next: URLSearchParams) => { next.delete("page"); start(() => router.push(`${pathname}?${next.toString()}`, { scroll: false })); };
  const toggle = (k: string, v: string) => {
    const next = new URLSearchParams(sp.toString());
    const cur = selected(k);
    const vals = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    if (vals.length) next.set(k, vals.join(",")); else next.delete(k);
    track("filter_used", { key: k, value: v });
    push(next);
  };
  const setParam = (k: string, v: string | null) => { const next = new URLSearchParams(sp.toString()); if (v) next.set(k, v); else next.delete(k); push(next); };
  const activeCount = groups.reduce((n, g) => n + selected(g.key).length, 0) + ["min", "max", "avail", "certified", "calibrated", "caratMin", "caratMax"].filter((k) => sp.get(k)).length;

  const panel = (
    <div className="space-y-1">
      <div className="border-b border-ivory-200 pb-5">
        <p className="label">Availability</p>
        <div className="flex flex-wrap gap-2">
          {[["", "All"], ["in_stock", "Ready to ship"], ["made_to_order", "Made to order"]].map(([v, l]) => (
            <button key={v} onClick={() => setParam("avail", v || null)} className={clsx("chip", (sp.get("avail") ?? "") === v ? "border-onyx bg-onyx text-ivory" : "border-ivory-300 text-graphite")}>{l}</button>
          ))}
        </div>
      </div>
      {groups.filter((g) => g.values.length > 0).map((g) => <Group key={g.key} g={g} selected={selected(g.key)} onToggle={(v) => toggle(g.key, v)} />)}
      <div className="border-b border-ivory-200 py-5">
        <p className="label">Price (INR)</p>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const next = new URLSearchParams(sp.toString()); ["min", "max"].forEach((k) => { const v = String(f.get(k) || ""); if (v) next.set(k, v); else next.delete(k); }); push(next); }}>
          <input name="min" type="number" min={0} placeholder="Min" defaultValue={sp.get("min") ?? ""} className="input h-10" aria-label="Minimum price" />
          <span className="text-graphite-300">–</span>
          <input name="max" type="number" min={0} placeholder={priceMax ? String(priceMax) : "Max"} defaultValue={sp.get("max") ?? ""} className="input h-10" aria-label="Maximum price" />
          <button className="btn-outline btn-sm h-10">Go</button>
        </form>
      </div>
      {ranges.map((r) => (
        <div key={r.min} className="border-b border-ivory-200 py-5">
          <p className="label">{r.label}</p>
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const next = new URLSearchParams(sp.toString()); [r.min, r.max].forEach((k) => { const v = String(f.get(k) || ""); if (v) next.set(k, v); else next.delete(k); }); push(next); }}>
            <input name={r.min} type="number" step={r.step ?? "0.01"} min={0} placeholder="Min" defaultValue={sp.get(r.min) ?? ""} className="input h-10" aria-label={`Minimum ${r.label}`} />
            <span className="text-graphite-300">–</span>
            <input name={r.max} type="number" step={r.step ?? "0.01"} min={0} placeholder="Max" defaultValue={sp.get(r.max) ?? ""} className="input h-10" aria-label={`Maximum ${r.label}`} />
            <button className="btn-outline btn-sm h-10">Go</button>
          </form>
        </div>
      ))}
      {extraToggles.map((t) => (
        <label key={t.key} className="flex cursor-pointer items-center gap-3 border-b border-ivory-200 py-4 text-[13px]">
          <input type="checkbox" checked={sp.get(t.key) === "1"} onChange={(e) => setParam(t.key, e.target.checked ? "1" : null)} className="h-4 w-4 accent-onyx" />{t.label}
        </label>
      ))}
      {activeCount > 0 && <button onClick={() => start(() => router.push(pathname, { scroll: false }))} className="mt-4 text-[12px] font-semibold uppercase tracking-[0.18em] underline underline-offset-4">Clear all filters</button>}
    </div>
  );

  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-4 border-y border-ivory-200 py-3">
        <button className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.18em] lg:hidden" onClick={() => setOpen(true)} data-testid="open-filters">Filter{activeCount ? ` (${activeCount})` : ""}</button>
        <p className="hidden text-[12px] text-graphite-500 lg:block" aria-live="polite">{pending ? "Updating…" : `${total} ${total === 1 ? "piece" : "pieces"}`}</p>
        <label className="flex items-center gap-2 text-[12px]">
          <span className="uppercase tracking-[0.16em] text-graphite-500">Sort</span>
          <select aria-label="Sort products" value={sp.get("sort") ?? ""} onChange={(e) => setParam("sort", e.target.value || null)} className="border-0 bg-transparent text-[13px] font-medium focus:ring-0" data-testid="sort-select">
            <option value="">Featured</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </label>
      </div>
      <aside className="hidden lg:block" aria-label="Filters">{panel}</aside>
      <div className={clsx("fixed inset-0 z-[65] lg:hidden transition-opacity", open ? "opacity-100" : "pointer-events-none opacity-0")} aria-hidden={!open}>
        <div className="absolute inset-0 bg-onyx/50" onClick={() => setOpen(false)} />
        <div className={clsx("absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-2xl bg-ivory-50 px-5 pb-28 pt-5 transition-transform duration-500", open ? "translate-y-0" : "translate-y-full")} role="dialog" aria-label="Filters">
          <div className="mb-3 flex items-center justify-between"><p className="font-serif text-2xl">Filters</p><button onClick={() => setOpen(false)} aria-label="Close filters" className="p-2"><CloseIcon /></button></div>
          {panel}
          <div className="fixed inset-x-0 bottom-0 border-t border-ivory-200 bg-ivory-50 p-4"><button className="btn-primary w-full" onClick={() => setOpen(false)}>Show {total} results</button></div>
        </div>
      </div>
    </>
  );
}

function Group({ g, selected, onToggle }: { g: FacetGroup; selected: string[]; onToggle: (v: string) => void }) {
  const [open, setOpen] = useState(selected.length > 0 || g.values.length <= 6);
  return (
    <div className="border-b border-ivory-200 py-4">
      <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-graphite-600">{g.label}{selected.length ? ` · ${selected.length}` : ""}</span>
        <ChevronIcon className={clsx("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className={clsx("mt-3 gap-2", g.key === "size" ? "grid grid-cols-5" : "flex flex-wrap")}>
          {g.values.map((v) => (
            <button key={v.value} onClick={() => onToggle(v.value)} aria-pressed={selected.includes(v.value)} className={clsx("chip justify-center", selected.includes(v.value) ? "border-onyx bg-onyx text-ivory" : "border-ivory-300 text-graphite hover:border-onyx")}>{v.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

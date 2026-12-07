"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addHeirloom, addOccasion, createBoard, updatePreferences } from "@/app/actions/experience";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okText: string, after?: () => void) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: (r as { error?: string }).error ?? "Something went wrong" });
    if (r.ok) { after?.(); router.refresh(); }
  });
  return { pending, msg, run };
}
const Msg = ({ m }: { m: { ok: boolean; text: string } | null }) => m && <p className={`text-[13px] ${m.ok ? "text-forest" : "text-danger"}`} role={m.ok ? "status" : "alert"}>{m.text}</p>;

export function OccasionForm() {
  const { pending, msg, run } = useRun();
  const [f, setF] = useState({ label: "", kind: "ANNIVERSARY", month: "1", day: "1", remindDaysBefore: "14" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="grid gap-3 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); run(() => addOccasion({ ...f, kind: f.kind as "OTHER" }), "Occasion saved", () => setF({ ...f, label: "" })); }}>
      <label className="sm:col-span-2 text-[12px]">Occasion<input className="input mt-1" required value={f.label} onChange={set("label")} placeholder="Our anniversary" /></label>
      <label className="text-[12px]">Type<select className="input mt-1" value={f.kind} onChange={set("kind")}>{["ANNIVERSARY", "BIRTHDAY", "WEDDING", "OTHER"].map((k) => <option key={k} value={k}>{k[0] + k.slice(1).toLowerCase()}</option>)}</select></label>
      <label className="text-[12px]">Month<select className="input mt-1" value={f.month} onChange={set("month")}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2000, i, 1).toLocaleString("en-GB", { month: "long" })}</option>)}</select></label>
      <label className="text-[12px]">Day<input type="number" min={1} max={31} className="input mt-1" value={f.day} onChange={set("day")} /></label>
      <label className="text-[12px] sm:col-span-2">Remind me (days before)<input type="number" min={1} max={60} className="input mt-1" value={f.remindDaysBefore} onChange={set("remindDaysBefore")} /></label>
      <div className="flex items-end sm:col-span-3"><button className="btn-primary" disabled={pending}>Add occasion</button></div>
      <div className="sm:col-span-5"><Msg m={msg} /></div>
    </form>
  );
}

export function BoardForm({ productId }: { productId?: string }) {
  const { pending, msg, run } = useRun();
  const [name, setName] = useState("");
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); run(() => createBoard(name, productId), "Board created", () => setName("")); }}>
      <label className="text-[12px]">New board<input className="input mt-1" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Wedding ideas" data-testid="board-name" /></label>
      <button className="btn-primary" disabled={pending} data-testid="board-create">Create board</button>
      <Msg m={msg} />
    </form>
  );
}

export function HeirloomForm() {
  const { pending, msg, run } = useRun();
  const [f, setF] = useState({ title: "", description: "", provenance: "" });
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); run(() => addHeirloom(f), "Heirloom recorded", () => setF({ title: "", description: "", provenance: "" })); }}>
      <label className="text-[12px]">Piece<input className="input mt-1" required maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Grandmother's emerald pendant" /></label>
      <label className="text-[12px]">Description<textarea className="input mt-1 min-h-24" required maxLength={2000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <label className="text-[12px]">Family history (optional)<textarea className="input mt-1 min-h-20" maxLength={1000} value={f.provenance} onChange={(e) => setF({ ...f, provenance: e.target.value })} /></label>
      <div><button className="btn-primary" disabled={pending}>Record heirloom</button></div>
      <Msg m={msg} />
    </form>
  );
}

const GEMS = ["Diamond", "Emerald", "Ruby", "Sapphire", "Spinel", "Tourmaline", "Tanzanite", "Aquamarine", "Morganite", "Garnet", "Amethyst", "Peridot", "Opal"];
const METALS = ["Yellow gold", "White gold", "Rose gold", "Platinum"];
const STYLES = ["Classic", "Contemporary", "Vintage-inspired", "Minimal", "Statement", "Everyday"];

export function PreferencesForm({ initial }: { initial: { marketingConsent: boolean; analyticsConsent: boolean; occasionReminders: boolean; alertEmails: boolean; gemstones: string[]; metals: string[]; styles: string[] } }) {
  const { pending, msg, run } = useRun();
  const [f, setF] = useState(initial);
  const toggle = (k: "gemstones" | "metals" | "styles", v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const Chips = ({ k, list }: { k: "gemstones" | "metals" | "styles"; list: string[] }) => <div className="mt-2 flex flex-wrap gap-2">{list.map((v) => <button type="button" key={v} aria-pressed={f[k].includes(v)} onClick={() => toggle(k, v)} className={`chip ${f[k].includes(v) ? "border-charcoal bg-charcoal text-porcelain" : "border-stone"}`}>{v}</button>)}</div>;
  const Check = ({ k, label }: { k: "marketingConsent" | "analyticsConsent" | "occasionReminders" | "alertEmails"; label: string }) => <label className="flex items-start gap-3 text-[14px]"><input type="checkbox" className="mt-1" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} /> {label}</label>;
  return (
    <form className="space-y-8" onSubmit={(e) => { e.preventDefault(); run(() => updatePreferences(f), "Preferences saved"); }}>
      <div><p className="font-serif text-2xl">Style profile</p><p className="text-[13px] text-graphite-500">Used to order recommendations when personalisation is on. Nothing is inferred without your consent.</p>
        <p className="mt-4 text-[12px] uppercase tracking-[0.16em] text-graphite-500">Gemstones</p><Chips k="gemstones" list={GEMS} />
        <p className="mt-4 text-[12px] uppercase tracking-[0.16em] text-graphite-500">Metals</p><Chips k="metals" list={METALS} />
        <p className="mt-4 text-[12px] uppercase tracking-[0.16em] text-graphite-500">Styles</p><Chips k="styles" list={STYLES} />
      </div>
      <div className="space-y-3"><p className="font-serif text-2xl">Communication &amp; privacy</p>
        <Check k="marketingConsent" label="Send me news of collections, events and the Journal by email." />
        <Check k="analyticsConsent" label="Personalise recommendations using my browsing on VEYRA." />
        <Check k="occasionReminders" label="Remind me before occasions I've saved." />
        <Check k="alertEmails" label="Email me when an item I'm watching is back in stock or changes price." />
      </div>
      <button className="btn-primary" disabled={pending}>Save preferences</button>
      <Msg m={msg} />
    </form>
  );
}

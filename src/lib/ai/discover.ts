import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { prisma } from "../db";

/**
 * VEYRA AI discovery. The model (when configured) only turns a description into catalogue FILTERS drawn from a
 * closed vocabulary; products always come from the database, so AI can never recommend anything outside the catalogue.
 * Without ANTHROPIC_API_KEY a deterministic local interpreter is used and clearly labelled as such.
 */
export const AI_MODEL = process.env.AI_MODEL || "claude-opus-5-5";
export const aiConfigured = () => !!process.env.ANTHROPIC_API_KEY;

export const FilterSchema = z.object({
  productType: z.enum(["JEWELLERY", "LOOSE_GEMSTONE", "LOOSE_DIAMOND", "ANY"]),
  categories: z.array(z.string()),
  gemstones: z.array(z.string()),
  metalColours: z.array(z.string()),
  occasions: z.array(z.string()),
  minBudgetInr: z.number().nullable(),
  maxBudgetInr: z.number().nullable(),
  labGrown: z.enum(["ONLY", "EXCLUDE", "EITHER"]),
  explanation: z.string(),
});
export type DiscoverFilters = z.infer<typeof FilterSchema>;

export type Vocab = { categories: string[]; gemstones: string[]; metalColours: string[]; occasions: string[] };

export async function catalogueVocabulary(): Promise<Vocab> {
  const rows = await prisma.product.findMany({ where: { status: "PUBLISHED" }, select: { metalColour: true, occasion: true, category: { select: { slug: true } }, gemstones: { select: { variety: true } } } });
  const uniq = (a: (string | null | undefined)[]) => [...new Set(a.filter(Boolean) as string[])].sort();
  return { categories: uniq(rows.map((r) => r.category.slug)), gemstones: uniq(rows.flatMap((r) => r.gemstones.map((g) => g.variety))), metalColours: uniq(rows.map((r) => r.metalColour)), occasions: uniq(rows.map((r) => r.occasion)) };
}

/** Keep only values that exist in the catalogue vocabulary (case-insensitive), whatever the source. */
export function sanitise(f: DiscoverFilters, v: Vocab): DiscoverFilters {
  const pick = (vals: string[], allowed: string[]) => [...new Set(vals.map((x) => allowed.find((a) => a.toLowerCase() === x.toLowerCase())).filter(Boolean) as string[])];
  const money = (n: number | null) => (n != null && Number.isFinite(n) && n > 0 && n < 1e9 ? Math.round(n) : null);
  return { ...f, categories: pick(f.categories, v.categories), gemstones: pick(f.gemstones, v.gemstones), metalColours: pick(f.metalColours, v.metalColours), occasions: pick(f.occasions, v.occasions), minBudgetInr: money(f.minBudgetInr), maxBudgetInr: money(f.maxBudgetInr), explanation: f.explanation.slice(0, 400) };
}

const NUM = /(\d+(?:\.\d+)?)\s*(k|thousand|l|lakh|lakhs|lac|cr|crore)?/i;
function inr(m: RegExpMatchArray) { const n = parseFloat(m[1]); const u = (m[2] || "").toLowerCase(); return u.startsWith("k") || u === "thousand" ? n * 1e3 : u.startsWith("l") ? n * 1e5 : u.startsWith("c") ? n * 1e7 : n; }

/** Deterministic interpreter: keyword and budget matching against the catalogue vocabulary. Not an AI model. */
export function localInterpret(text: string, v: Vocab): DiscoverFilters {
  const t = ` ${text.toLowerCase()} `;
  const has = (w: string) => t.includes(w.toLowerCase());
  const categories = v.categories.filter((c) => { const base = c.replace(/-/g, " ").replace(/s$/, ""); return has(base) || has(c.replace(/-/g, " ")); });
  if (/(engagement|propos)/.test(t) && v.categories.includes("engagement-rings")) categories.push("engagement-rings");
  const gemstones = v.gemstones.filter((g) => has(g.split(" ")[0]));
  const metalColours = v.metalColours.filter((m) => has(m.toLowerCase()) || (m === "Yellow" && has("gold ") && !has("white gold") && !has("rose gold")));
  const occasions = v.occasions.filter((o) => has(o)).concat(/(gift|present)/.test(t) && v.occasions.includes("Gifting") ? ["Gifting"] : []);
  let min: number | null = null, max: number | null = null;
  const under = t.match(new RegExp(`(?:under|below|less than|upto|up to|max|within)\\s*(?:₹|rs\\.?|inr)?\\s*${NUM.source}`, "i"));
  const over = t.match(new RegExp(`(?:over|above|more than|from|min)\\s*(?:₹|rs\\.?|inr)?\\s*${NUM.source}`, "i"));
  if (under) max = inr(under);
  if (over) min = inr(over);
  const productType = /loose diamond/.test(t) ? "LOOSE_DIAMOND" : /(loose|parcel|matched pair|calibrated)/.test(t) ? "LOOSE_GEMSTONE" : categories.length ? "JEWELLERY" : "ANY";
  const labGrown = /(lab[- ]?grown|laboratory)/.test(t) ? "ONLY" : /natural diamond/.test(t) ? "EXCLUDE" : "EITHER";
  const parts = [gemstones.join(", "), categories.map((c) => c.replace(/-/g, " ")).join(", "), metalColours.length ? `${metalColours.join("/")} metal` : "", max ? `under ₹${max.toLocaleString("en-IN")}` : "", min ? `over ₹${min.toLocaleString("en-IN")}` : ""].filter(Boolean);
  return { productType, categories: [...new Set(categories)], gemstones, metalColours, occasions: [...new Set(occasions)], minBudgetInr: min, maxBudgetInr: max, labGrown, explanation: parts.length ? `Matched keywords: ${parts.join(" · ")}.` : "No catalogue keywords recognised — showing a broad selection." };
}

export type InterpretResult = { filters: DiscoverFilters; provider: "anthropic" | "local"; model: string | null; inputTokens: number; outputTokens: number; note?: string };

export async function interpret(text: string, v: Vocab): Promise<InterpretResult> {
  if (!aiConfigured()) return { filters: localInterpret(text, v), provider: "local", model: null, inputTokens: 0, outputTokens: 0 };
  const client = new Anthropic();
  const system = `You translate a jewellery shopper's description into catalogue filters for VEYRA, a gemstone and jewellery house in India. Use ONLY values from these lists (exact spelling); leave a list empty when the shopper did not express that preference. Never invent products, prices or stones.
categories: ${v.categories.join(", ")}
gemstones: ${v.gemstones.join(", ")}
metalColours: ${v.metalColours.join(", ")}
occasions: ${v.occasions.join(", ")}
Budgets are in Indian rupees (1 lakh = 100000). explanation: one short sentence to the shopper describing what you are showing.`;
  const response = await client.messages.parse({
    model: AI_MODEL,
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(FilterSchema) },
    system,
    messages: [{ role: "user", content: text }],
  });
  const usage = { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens };
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return { filters: localInterpret(text, v), provider: "local", model: null, ...usage, note: "The AI model did not return usable filters, so the local keyword interpreter was used." };
  }
  const checked = FilterSchema.safeParse(response.parsed_output);
  if (!checked.success) return { filters: localInterpret(text, v), provider: "local", model: null, ...usage, note: "AI output failed validation; the local keyword interpreter was used." };
  return { filters: checked.data, provider: "anthropic", model: response.model, ...usage };
}

/** Indicative cost in USD for logged usage (list prices per 1M tokens; update when pricing changes). */
export const PRICE_PER_MTOK: Record<string, [number, number]> = { "claude-opus-5-5": [4, 20], "claude-sonnet-5-5": [2, 10], "claude-haiku-5-5": [0.1, 0.5] };
export function costUsd(model: string | null, input: number, output: number) {
  const p = (model && Object.entries(PRICE_PER_MTOK).find(([k]) => model.startsWith(k))?.[1]) || null;
  return p ? (input * p[0] + output * p[1]) / 1e6 : 0;
}

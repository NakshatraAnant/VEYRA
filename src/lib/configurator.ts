// Configurator rules: only combinations permitted by the product's manufacturing options are accepted.

export interface ConfigOption {
  dimension: string;
  code: string;
  label: string;
  priceDeltaMinor: number;
  leadTimeDays: number;
  available: boolean;
  isDefault: boolean;
  excludes: string[];
  swatch?: string | null;
}

export type Selection = Record<string, string>;

export function dimensionsOf(options: ConfigOption[]) {
  return [...new Set(options.map((o) => o.dimension))];
}

export function defaultSelection(options: ConfigOption[]): Selection {
  const sel: Selection = {};
  for (const dim of dimensionsOf(options)) {
    const opts = options.filter((o) => o.dimension === dim && o.available);
    const pick = opts.find((o) => o.isDefault && !conflicts(o, sel, options)) ?? opts.find((o) => !conflicts(o, sel, options));
    if (pick) sel[dim] = pick.code;
  }
  return sel;
}

function conflicts(opt: ConfigOption, sel: Selection, options: ConfigOption[]) {
  const chosen = Object.entries(sel)
    .filter(([d]) => d !== opt.dimension)
    .map(([d, c]) => options.find((o) => o.dimension === d && o.code === c))
    .filter(Boolean) as ConfigOption[];
  return chosen.some((c) => c.excludes.includes(opt.code) || opt.excludes.includes(c.code));
}

/** Annotate each option with whether it can be chosen given the rest of the current selection. */
export function optionStates(options: ConfigOption[], sel: Selection) {
  return options.map((o) => ({ ...o, selectable: o.available && !conflicts(o, sel, options) }));
}

export function validateSelection(options: ConfigOption[], sel: Selection) {
  const errors: string[] = [];
  const chosen: ConfigOption[] = [];
  for (const dim of dimensionsOf(options)) {
    const code = sel[dim];
    if (!code) { errors.push(`Please choose a ${dim.toLowerCase().replace(/_/g, " ")}`); continue; }
    const opt = options.find((o) => o.dimension === dim && o.code === code);
    if (!opt) { errors.push(`Unsupported ${dim.toLowerCase()} option`); continue; }
    if (!opt.available) { errors.push(`${opt.label} is currently unavailable`); continue; }
    chosen.push(opt);
  }
  for (const k of Object.keys(sel)) if (!dimensionsOf(options).includes(k)) errors.push(`Unknown option ${k}`);
  for (const a of chosen) for (const b of chosen) if (a !== b && a.excludes.includes(b.code)) errors.push(`${a.label} cannot be combined with ${b.label}`);
  const unique = [...new Set(errors)];
  return {
    ok: unique.length === 0,
    errors: unique,
    priceDeltaMinor: chosen.reduce((s, o) => s + o.priceDeltaMinor, 0),
    leadTimeDays: chosen.reduce((m, o) => Math.max(m, o.leadTimeDays), 0),
    summary: chosen.map((o) => ({ dimension: o.dimension, code: o.code, label: o.label })),
    key: selectionKey(sel),
  };
}

export function selectionKey(sel: Selection) {
  return Object.keys(sel).sort().map((k) => `${k}:${sel[k]}`).join("|");
}

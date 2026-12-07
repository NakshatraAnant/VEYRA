import { cache } from "react";
import { prisma } from "./db";
import { DEFAULT_PRICING, type PricingConfig } from "./pricing";

export interface ContactSettings { email: string; phone: string; whatsapp: string; address: string; hours: string; grievanceOfficer: string }

const DEFAULTS = {
  pricing: DEFAULT_PRICING as PricingConfig,
  contact: { email: "concierge@veyra.example", phone: "Pending configuration", whatsapp: "", address: "Studio address pending configuration", hours: "Mon–Sat, 10:00–19:00 IST", grievanceOfficer: "To be appointed (required before launch)" } as ContactSettings,
  announcement: { enabled: true, text: "Complimentary insured shipping across India on orders above ₹25,000" },
  footerNote: "Prices shown in INR and inclusive of applicable GST unless stated otherwise.",
};

export type SettingKey = keyof typeof DEFAULTS;

export const getSetting = cache(async <K extends SettingKey>(key: K): Promise<(typeof DEFAULTS)[K]> => {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key } });
    if (row) return { ...(DEFAULTS[key] as object), ...(row.value as object) } as (typeof DEFAULTS)[K];
  } catch {}
  return DEFAULTS[key];
});

export const SETTING_DEFAULTS = DEFAULTS;

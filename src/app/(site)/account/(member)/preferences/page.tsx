import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PreferencesForm } from "@/components/life/forms";

export const metadata: Metadata = { title: "Preferences", robots: { index: false } };

export default async function Preferences() {
  const user = await requireUser("/account/preferences");
  const p = await prisma.customerProfile.findUnique({ where: { userId: user.id } });
  const prefs = (p?.preferences ?? {}) as Partial<{ occasionReminders: boolean; alertEmails: boolean; gemstones: string[]; metals: string[]; styles: string[] }>;
  return (
    <div>
      <h2 className="font-serif text-3xl">Preferences &amp; privacy</h2>
      <div className="mt-6"><PreferencesForm initial={{ marketingConsent: p?.marketingConsent ?? false, analyticsConsent: p?.analyticsConsent ?? false, occasionReminders: prefs.occasionReminders ?? false, alertEmails: prefs.alertEmails ?? false, gemstones: prefs.gemstones ?? [], metals: prefs.metals ?? [], styles: prefs.styles ?? [] }} /></div>
    </div>
  );
}

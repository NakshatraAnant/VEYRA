"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export function CookieConsent() {
  const [show, setShow] = useState(false);
  useEffect(() => { try { if (!localStorage.getItem("veyra_consent")) setShow(true); } catch {} }, []);
  const save = (analytics: boolean, marketing: boolean) => {
    localStorage.setItem("veyra_consent", JSON.stringify({ analytics, marketing, at: new Date().toISOString() }));
    setShow(false);
  };
  if (!show) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-xl border border-ivory-200 bg-ivory-50 p-5 shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5" role="dialog" aria-label="Cookie preferences" data-testid="cookie-consent">
      <p className="font-serif text-xl">Your privacy</p>
      <p className="mt-2 text-[13px] leading-relaxed text-graphite-500">We use essential cookies to run this site (bag, sign-in, preferences). With your permission we would also use analytics cookies to improve it. See our <Link href="/policies/privacy" className="underline">Privacy Policy</Link>.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-primary btn-sm" onClick={() => save(false, false)}>Essential only</button>
        <button className="btn-outline btn-sm" onClick={() => save(true, false)}>Allow analytics</button>
      </div>
    </div>
  );
}

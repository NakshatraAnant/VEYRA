"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSearch } from "@/app/actions/experience";

export function SaveSearch({ signedIn, title }: { signedIn: boolean; title: string }) {
  const path = usePathname();
  const sp = useSearchParams();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const full = `${path}${sp.toString() ? `?${sp}` : ""}`;
  if (!signedIn) return <Link href={`/account/login?next=${encodeURIComponent(full)}`} className="text-[11px] uppercase tracking-[0.16em] link-underline">Sign in to save this search</Link>;
  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" disabled={pending} className="text-[11px] uppercase tracking-[0.16em] link-underline" data-testid="save-search" onClick={() => start(async () => { const r = await saveSearch(`${title}${sp.toString() ? " (filtered)" : ""}`, full, false); setMsg(r.ok ? "Saved to your searches" : r.error); })}>Save this search</button>
      {msg && <span className="text-[12px] text-graphite-500" role="status">{msg}</span>}
    </span>
  );
}

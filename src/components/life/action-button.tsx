"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** Runs a server action directly, shows its error inline, then refreshes server data. */
export function ActionButton({ action, children, className = "btn-outline", confirm, done, testId }: { action: () => Promise<{ ok: boolean; error?: string } & Record<string, unknown>>; children: React.ReactNode; className?: string; confirm?: string; done?: string; testId?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" className={className} disabled={pending} data-testid={testId} onClick={() => { if (confirm && !window.confirm(confirm)) return; start(async () => { const r = await action(); setMsg(r.ok ? (done ? (typeof r.ref === "string" ? `${done} Reference ${r.ref}.` : done) : null) : (r as { error?: string }).error ?? "Something went wrong"); router.refresh(); }); }}>{pending ? "…" : children}</button>
      {msg && <span className="text-[12px] text-graphite-500" role="status">{msg}</span>}
    </span>
  );
}

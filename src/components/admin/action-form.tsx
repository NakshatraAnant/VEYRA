"use client";
import { useEffect, useId, useState } from "react";

const FLASH_KEY = "veyra:admin-flash";
import clsx from "clsx";
import { FormAlert } from "@/components/forms/field";
import type { FormState } from "@/lib/validation";

/** Generic admin form bound to a server action returning FormState. Field errors are exposed via data attributes. */
export function ActionForm({ action, children, submit = "Save", className, submitClass = "btn-primary btn-sm", confirm, testId }: { action: (s: FormState, fd: FormData) => Promise<FormState>; children?: React.ReactNode; submit?: string | null; className?: string; submitClass?: string; confirm?: string; testId?: string }) {
  // State is held locally and the action awaited directly (not via useActionState), so feedback and
  // redirects never depend on the router committing the revalidated tree.
  const autoId = useId();
  const flashKey = testId ?? autoId;
  const [state, setState] = useState<FormState>(null);
  const [pending, setPending] = useState(false);
  // Disable submit until hydrated so feedback is never lost to a pre-hydration full-page post.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    try {
      const raw = sessionStorage.getItem(FLASH_KEY);
      if (!raw) return;
      const f = JSON.parse(raw) as { key: string; path: string; state: FormState };
      if (f.key === flashKey && f.path === location.pathname + location.search) { sessionStorage.removeItem(FLASH_KEY); setState(f.state); }
    } catch {}
  }, [flashKey]);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    if (confirm && !window.confirm(confirm)) return;
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter ?? undefined);
    setPending(true);
    try {
      const r = await action(state, fd);
      const to = r?.ok ? r.redirectTo : undefined;
      if (to && to.startsWith("/") && !to.startsWith("//")) { window.location.assign(to); return; }
      if (r?.ok) {
        // Full reload so every panel on the page reflects the change; the message survives via a one-shot flash.
        try { sessionStorage.setItem(FLASH_KEY, JSON.stringify({ key: flashKey, path: location.pathname + location.search, state: r })); } catch {}
        window.location.reload();
        return;
      }
      setState(r);
      setPending(false);
    } catch {
      setState({ ok: false, error: "Something went wrong. Please try again." });
      setPending(false);
    }
  }
  return (
    <form onSubmit={onSubmit} className={clsx("space-y-4", className)} data-testid={testId}>
      <FormAlert state={state} />
      {state?.fieldErrors && Object.keys(state.fieldErrors).length > 0 && (
        <ul className="text-[12px] text-danger">{Object.entries(state.fieldErrors).map(([k, v]) => <li key={k}><strong>{k}</strong>: {v}</li>)}</ul>
      )}
      {children}
      {submit && <button className={submitClass} disabled={pending || !ready} data-testid={testId ? `${testId}-submit` : undefined}>{pending ? "Saving…" : submit}</button>}
    </form>
  );
}

export function F({ label, name, defaultValue, type = "text", as, options, required, placeholder, rows, className, hint, step, disabled }: { label: string; name: string; defaultValue?: string | number | null; type?: string; as?: "textarea" | "select"; options?: (string | [string, string])[]; required?: boolean; placeholder?: string; rows?: number; className?: string; hint?: string; step?: string; disabled?: boolean }) {
  const id = `a-${name.replace(/[^a-z0-9]/gi, "-")}`;
  const dv = defaultValue == null ? undefined : String(defaultValue);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-graphite-600">{label}{required && " *"}</label>
      {as === "textarea" ? <textarea id={id} name={name} defaultValue={dv} rows={rows ?? 4} required={required} placeholder={placeholder} disabled={disabled} className="input text-[13px]" />
        : as === "select" ? <select id={id} name={name} defaultValue={dv} required={required} disabled={disabled} className="input text-[13px]">{options?.map((o) => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>)}</select>
        : <input id={id} name={name} type={type} defaultValue={dv} required={required} placeholder={placeholder} step={step} disabled={disabled} className="input text-[13px]" />}
      {hint && <p className="mt-1 text-[11px] text-graphite-500">{hint}</p>}
    </div>
  );
}

export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="accent-onyx" /> {label}</label>;
}

/** Shows a saved-action flash at page level when the form that produced it is no longer rendered (e.g. Publish after publishing). */
export function AdminFlash() {
  const [state, setState] = useState<FormState>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem(FLASH_KEY);
        if (!raw) return;
        sessionStorage.removeItem(FLASH_KEY);
        const f = JSON.parse(raw) as { path: string; state: FormState };
        if (f.path === location.pathname + location.search) setState(f.state);
      } catch {}
    }, 50);
    return () => clearTimeout(t);
  }, []);
  return state ? <div className="mb-4"><FormAlert state={state} /></div> : null;
}

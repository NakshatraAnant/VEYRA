import clsx from "clsx";

type Common = { name: string; label: string; error?: string; hint?: string; className?: string; required?: boolean };

export function Field({ name, label, error, hint, className, required, as = "input", options, ...rest }: Common & { as?: "input" | "textarea" | "select"; options?: (string | [string, string])[] } & React.InputHTMLAttributes<HTMLInputElement> & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = `f-${name.replace(/[^a-z0-9]/gi, "-")}`;
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  const common = { id, name, required, "aria-invalid": !!error || undefined, "aria-describedby": describedBy, className: clsx("input", error && "border-danger") };
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}{required && <span className="text-champagne-700"> *</span>}</label>
      {as === "textarea" ? <textarea {...common} {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
        : as === "select" ? (
          <select {...common} defaultValue={(rest as { defaultValue?: string }).defaultValue}>
            {options?.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
          </select>
        ) : <input {...common} {...(rest as React.InputHTMLAttributes<HTMLInputElement>)} />}
      {error ? <p id={`${id}-err`} className="mt-1.5 text-[12px] text-danger">{error}</p> : hint ? <p id={`${id}-hint`} className="mt-1.5 text-[12px] text-graphite-500">{hint}</p> : null}
    </div>
  );
}

export function FormAlert({ state }: { state: { ok?: boolean; error?: string; message?: string } | null }) {
  if (!state) return null;
  if (state.ok && state.message) return <p role="status" className="border border-success/30 bg-success/5 px-4 py-3 text-[13px] text-success">{state.message}</p>;
  if (state.error) return <p role="alert" className="border border-danger/30 bg-danger/5 px-4 py-3 text-[13px] text-danger">{state.error}</p>;
  return null;
}

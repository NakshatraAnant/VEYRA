import Link from "@/components/admin/link";
import clsx from "clsx";

export function AdminHeader({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-serif text-3xl md:text-4xl">{title}</h1>{sub && <p className="mt-1 text-[13px] text-graphite-500">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, note, href, tone }: { label: string; value: React.ReactNode; note?: string; href?: string; tone?: "warn" | "good" }) {
  const body = (<><p className="text-[11px] font-semibold uppercase tracking-wider text-graphite-500">{label}</p><p className={clsx("mt-2 font-serif text-3xl", tone === "warn" && "text-danger", tone === "good" && "text-success")}>{value}</p>{note && <p className="mt-1 text-[11px] text-graphite-500">{note}</p>}</>);
  return href ? <Link href={href} className="admin-card block hover:border-onyx">{body}</Link> : <div className="admin-card">{body}</div>;
}

export function Section({ title, children, actions, className }: { title: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return <section className={clsx("admin-card", className)}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-serif text-xl">{title}</h2>{actions}</div>{children}</section>;
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return <form className="mb-5 flex flex-wrap items-end gap-3 text-[13px]">{children}<button className="btn-outline btn-sm">Apply</button></form>;
}

export function Denied({ perm }: { perm: string }) {
  return <div className="admin-card text-[14px]">Your role does not include <code>{perm}</code>.</div>;
}

export const fmtDate = (d?: Date | null, time = false) => (d ? d.toLocaleString("en-IN", time ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }) : "—");

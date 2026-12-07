import Link from "@/components/admin/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { can, ROLE_LABELS, type Permission } from "@/lib/rbac";
import { logout } from "@/app/actions/auth";
import { demoPaymentsAllowed } from "@/lib/env";
import { AdminFlash } from "@/components/admin/action-form";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · VEYRA Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV: [string, string, Permission][] = [
  ["Dashboard", "/admin", "dashboard.view"], ["Products", "/admin/products", "products.view"], ["Inventory", "/admin/inventory", "inventory.view"],
  ["Orders", "/admin/orders", "orders.view"], ["Returns & refunds", "/admin/returns", "refunds.manage"], ["Enquiries", "/admin/enquiries", "enquiries.view"],
  ["Trade", "/admin/trade", "trade.view"], ["Suppliers", "/admin/suppliers", "suppliers.view"], ["Content", "/admin/content", "content.edit"],
  ["Reviews", "/admin/reviews", "content.edit"],
  ["Academy & gamification", "/admin/experience", "experience.edit"], ["Members & invitations", "/admin/members", "members.manage"], ["Events", "/admin/events", "members.manage"],
  ["Exhibitions & stories", "/admin/exhibitions", "experience.edit"], ["Media & 3D assets", "/admin/media", "products.edit"], ["Insights", "/admin/insights", "insights.view"],
  ["Finance", "/admin/finance", "finance.view"], ["Users & roles", "/admin/users", "users.manage"], ["Settings", "/admin/settings", "settings.edit"],
  ["Messages", "/admin/messages", "settings.edit"], ["Audit log", "/admin/audit", "audit.view"],
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff("dashboard.view");
  return (
    <div className="min-h-screen bg-ivory-50 text-onyx lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="bg-onyx text-ivory lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <Link href="/admin" className="font-serif text-2xl tracking-[0.3em]">VEYRA</Link>
          <p className="text-[10px] uppercase tracking-[0.25em] text-champagne lg:mt-1">Admin</p>
        </div>
        <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-0.5">
          {NAV.filter(([, , p]) => can(user.role, p)).map(([l, h]) => <Link key={h} href={h} className="block whitespace-nowrap px-3 py-2 text-[13px] text-ivory/80 hover:bg-white/10 hover:text-ivory">{l}</Link>)}
        </nav>
        <div className="hidden border-t border-white/10 px-5 py-4 text-[12px] lg:block">
          <p className="font-medium">{user.name}</p><p className="text-ivory/60">{ROLE_LABELS[user.role]}</p>
          <div className="mt-3 flex gap-3"><Link href="/" className="underline">View site</Link><form action={logout}><button className="underline">Sign out</button></form></div>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="border-b border-champagne/40 bg-champagne-100 px-6 py-2 text-[12px] text-onyx">
          <strong>Development environment.</strong> Catalogue, suppliers and any orders marked “Demo” are demonstration data, not business performance.{demoPaymentsAllowed() ? " Payments are in demo mode — no money moves." : ""}
          <span className="float-right lg:hidden"><form action={logout} className="inline"><button className="underline">Sign out</button></form></span>
        </div>
        <main className="p-5 md:p-8"><AdminFlash />{children}</main>
      </div>
    </div>
  );
}

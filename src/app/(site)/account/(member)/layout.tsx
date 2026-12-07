import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const trade = await prisma.tradeAccount.findUnique({ where: { userId: user.id } });
  const links = [["Overview", "/account"], ["VEYRA Life", "/account/life"], ["Orders", "/account/orders"], ["Wishlist", "/wishlist"], ["Enquiries & appointments", "/account/enquiries"], ["Documents & service", "/account/documents"], ["Addresses", "/account/addresses"], ["Membership", "/account/membership"], ["Achievements & collection", "/account/achievements"], ["Designs", "/account/designs"], ["Style boards", "/account/boards"], ["Occasions", "/account/occasions"], ["Searches & alerts", "/account/searches"], ["Heirlooms", "/account/heirlooms"], ["Preferences", "/account/preferences"], ...(trade ? [["Trade", "/account/trade"]] : [])];
  return (
    <section className="container-luxe py-12 md:py-16">
      <p className="eyebrow text-champagne-700">My account</p>
      <h1 className="display mt-3 text-5xl">Welcome, {user.name.split(" ")[0]}</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <nav className="lg:col-span-3" aria-label="Account">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto border-b border-ivory-200 lg:block lg:border-0">
            {links.map(([l, h]) => <li key={h}><Link href={h} className="block whitespace-nowrap px-3 py-2.5 text-[14px] hover:bg-ivory-100">{l}</Link></li>)}
            <li><form action={logout}><button className="w-full px-3 py-2.5 text-left text-[14px] text-graphite-500 hover:bg-ivory-100" data-testid="logout">Sign out</button></form></li>
          </ul>
        </nav>
        <div className="min-w-0 lg:col-span-9">{children}</div>
      </div>
    </section>
  );
}

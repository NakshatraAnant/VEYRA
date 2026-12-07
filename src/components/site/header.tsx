"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Logo } from "./logo";
import { BagIcon, ChevronIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./icons";
import type { NAV } from "@/lib/site";

type Nav = typeof NAV;

export function Header({ nav, cartCount: serverCartCount, wishlistCount: serverWishlistCount, userName, isStaff, announcement }: { nav: Nav; cartCount: number; wishlistCount: number; userName: string | null; isStaff: boolean; announcement: string | null }) {
  const pathname = usePathname();
  // Counts follow the server value, and are updated immediately by client events after mutations.
  const [cartCount, setCartCount] = useState(serverCartCount);
  const [wishlistCount, setWishlistCount] = useState(serverWishlistCount);
  useEffect(() => setCartCount(serverCartCount), [serverCartCount]);
  useEffect(() => setWishlistCount(serverWishlistCount), [serverWishlistCount]);
  useEffect(() => {
    const onCart = (e: Event) => { const n = (e as CustomEvent<number>).detail; if (typeof n === "number") setCartCount(n); };
    const onWish = (e: Event) => { const n = (e as CustomEvent<number>).detail; if (typeof n === "number") setWishlistCount(n); };
    window.addEventListener("veyra:cart", onCart); window.addEventListener("veyra:wishlist", onWish);
    return () => { window.removeEventListener("veyra:cart", onCart); window.removeEventListener("veyra:wishlist", onWish); };
  }, []);
  const overlay = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMobile(false); setOpen(null); setSearch(false); }, [pathname]);
  useEffect(() => { document.body.style.overflow = mobile || search ? "hidden" : ""; }, [mobile, search]);

  const solid = !overlay || scrolled || open || mobile;
  const enter = (label: string) => { if (timer.current) clearTimeout(timer.current); setOpen(label); };
  const leave = () => { timer.current = setTimeout(() => setOpen(null), 120); };
  const active = nav.find((n) => n.label === open && "columns" in n);

  return (
    <>
      {announcement && <div className="bg-charcoal text-center text-[11px] tracking-[0.18em] text-stone py-2 px-4 uppercase">{announcement}</div>}
      <header className={clsx("sticky top-0 z-50 transition-colors duration-500", solid ? "bg-porcelain/95 backdrop-blur-md text-charcoal border-b border-stone/70" : "bg-transparent text-ivory border-b border-transparent", overlay && "-mb-[76px] lg:-mb-[124px]")} onMouseLeave={leave}>
        <div className="container-luxe">
          <div className="flex h-[76px] items-center justify-between lg:h-[72px]">
            <div className="flex flex-1 items-center gap-3">
              <button className="lg:hidden -ml-2 p-2" aria-label="Open menu" onClick={() => setMobile(true)}><MenuIcon /></button>
              <button className="hidden lg:inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em]" onClick={() => setSearch(true)} aria-label="Search"><SearchIcon /> <span>Search</span></button>
            </div>
            <Link href="/" className="shrink-0" aria-label="VEYRA home"><Logo light={!solid} /></Link>
            <div className="flex flex-1 items-center justify-end gap-1 sm:gap-3">
              <button className="lg:hidden p-2" onClick={() => setSearch(true)} aria-label="Search"><SearchIcon /></button>
              <Link href="/trade" className="hidden xl:inline text-[11px] uppercase tracking-[0.2em] mr-3 link-underline">Trade</Link>
              <Link href="/concierge" className="hidden xl:inline text-[11px] uppercase tracking-[0.2em] mr-3 link-underline">Concierge</Link>
              <Link href={isStaff ? "/admin" : userName ? "/account" : "/account/login"} className="p-2" aria-label={userName ? `Account (${userName})` : "Sign in"}><UserIcon /></Link>
              <Link href="/wishlist" className="relative p-2" aria-label={`Wishlist (${wishlistCount})`}><HeartIcon />{wishlistCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-champagne px-1 text-[9px] font-bold text-onyx">{wishlistCount}</span>}</Link>
              <Link href="/cart" className="relative p-2" aria-label={`Shopping bag (${cartCount})`} data-testid="bag-link"><BagIcon />{cartCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-champagne px-1 text-[9px] font-bold text-onyx" data-testid="bag-count">{cartCount}</span>}</Link>
            </div>
          </div>
          <nav className="hidden lg:flex h-[52px] items-center justify-center gap-5 xl:gap-8" aria-label="Primary">
            {nav.map((n) => (
              <div key={n.label} onMouseEnter={() => ("columns" in n ? enter(n.label) : setOpen(null))} onFocus={() => "columns" in n && enter(n.label)}>
                <Link href={n.href} className={clsx("text-[11px] xl:text-[11.5px] font-medium uppercase tracking-[0.16em] xl:tracking-[0.2em] whitespace-nowrap py-4 link-underline", pathname.startsWith(n.href) && "text-forest")} aria-expanded={"columns" in n ? open === n.label : undefined}>{n.label}</Link>
              </div>
            ))}
          </nav>
        </div>
        {active && "columns" in active && (
          <div className="absolute inset-x-0 top-full border-t border-stone/70 bg-porcelain text-charcoal shadow-[0_30px_60px_-30px_rgba(0,0,0,0.25)] animate-fade-up" onMouseEnter={() => enter(active.label)}>
            <div className="container-luxe grid grid-cols-12 gap-10 py-12">
              <div className="col-span-3">
                <p className="eyebrow text-champagne-700">{active.label}</p>
                <Link href={active.href} className="mt-4 block font-serif text-3xl leading-tight hover:text-champagne-700">Explore all {active.label.toLowerCase()} →</Link>
              </div>
              {(active.columns ?? []).map((c, i) => (
                <div key={i} className="col-span-3">
                  {c.title && <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-graphite-500">{c.title}</p>}
                  <ul className={clsx("space-y-2.5", !c.title && "pt-[30px]")}>
                    {c.links.map((l) => <li key={l.href}><Link href={l.href} className="text-[14px] text-graphite hover:text-champagne-700">{l.label}</Link></li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Mobile drawer */}
      <div className={clsx("fixed inset-0 z-[60] lg:hidden transition-opacity duration-300", mobile ? "opacity-100" : "pointer-events-none opacity-0")} aria-hidden={!mobile}>
        <div className="absolute inset-0 bg-onyx/50" onClick={() => setMobile(false)} />
        <div className={clsx("absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-ivory-50 transition-transform duration-500 ease-(--ease-luxe)", mobile ? "translate-x-0" : "-translate-x-full")} role="dialog" aria-label="Menu">
          <div className="flex h-[76px] items-center justify-between border-b border-ivory-200 px-5">
            <Logo />
            <button onClick={() => setMobile(false)} aria-label="Close menu" className="p-2"><CloseIcon /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {nav.map((n) => <MobileItem key={n.label} item={n} />)}
            <div className="mt-6 space-y-3 border-t border-ivory-200 pt-6 text-[14px]">
              {[["VEYRA Life", "/account/life"], ["VEYRA Academy", "/academy"], ["VEYRA Concierge", "/concierge"], ["Gemstone Sourcing", "/sourcing"], ["VEYRA Trade", "/trade"], ["Journal", "/journal"], ["About VEYRA", "/about"], ["Contact", "/contact"]].map(([l, h]) => <Link key={h} href={h} className="block text-graphite">{l}</Link>)}
            </div>
          </div>
          <div className="border-t border-ivory-200 p-5">
            <Link href={userName ? "/account" : "/account/login"} className="btn-primary w-full">{userName ? `My account` : "Sign in"}</Link>
          </div>
        </div>
      </div>

      {search && <SearchOverlay onClose={() => setSearch(false)} />}
    </>
  );
}

function MobileItem({ item }: { item: Nav[number] }) {
  const [o, setO] = useState(false);
  if (!("columns" in item)) return <Link href={item.href} className="block border-b border-ivory-200 py-4 font-serif text-2xl">{item.label}</Link>;
  return (
    <div className="border-b border-ivory-200">
      <button className="flex w-full items-center justify-between py-4 font-serif text-2xl" onClick={() => setO(!o)} aria-expanded={o}>{item.label}<ChevronIcon className={clsx("transition-transform", o && "rotate-180")} /></button>
      {o && (
        <div className="pb-4">
          <Link href={item.href} className="mb-2 block text-[13px] font-semibold uppercase tracking-[0.16em] text-champagne-700">View all</Link>
          {(item.columns ?? []).flatMap((c) => c.links).map((l) => <Link key={l.href + l.label} href={l.href} className="block py-1.5 text-[15px] text-graphite">{l.label}</Link>)}
        </div>
      )}
    </div>
  );
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] bg-onyx/95 text-ivory backdrop-blur-sm animate-fade-up" role="dialog" aria-label="Search">
      <div className="container-luxe pt-8">
        <div className="flex justify-end"><button onClick={onClose} aria-label="Close search" className="p-2"><CloseIcon /></button></div>
        <form className="mx-auto mt-16 max-w-3xl" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}>
          <label htmlFor="site-search" className="eyebrow text-champagne">Search VEYRA</label>
          <input id="site-search" ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Emerald ring, matched pair, laboratory-grown…" className="mt-4 w-full border-b border-ivory/30 bg-transparent pb-4 font-serif text-4xl md:text-5xl placeholder:text-ivory/30 focus:border-champagne focus:outline-none" />
          <div className="mt-8 flex flex-wrap gap-2">
            {["Emerald", "Sapphire ring", "Laboratory-grown", "Matched pair", "Tennis bracelet", "Engagement"].map((s) => <button type="button" key={s} onClick={() => router.push(`/search?q=${encodeURIComponent(s)}`)} className="chip border-ivory/30 text-ivory/80 hover:border-champagne hover:text-champagne">{s}</button>)}
          </div>
        </form>
      </div>
    </div>
  );
}

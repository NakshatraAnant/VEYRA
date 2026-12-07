import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { CookieConsent } from "@/components/site/cookie-consent";
import { CurrencyProvider } from "@/components/site/providers";
import { NAV } from "@/lib/site";
import { cartCount, wishlistProductIds } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { getCurrencies, getDisplayCurrency } from "@/lib/currency";
import { getSetting } from "@/lib/settings";
import { isStaff } from "@/lib/rbac";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [user, count, wl, currency, currencies, announcement, contact, footerNote] = await Promise.all([
    getCurrentUser(), cartCount(), wishlistProductIds(), getDisplayCurrency(), getCurrencies(), getSetting("announcement"), getSetting("contact"), getSetting("footerNote"),
  ]);
  return (
    <CurrencyProvider value={currency}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-onyx focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
      <Header nav={NAV} cartCount={count} wishlistCount={wl.length} userName={user?.name ?? null} isStaff={isStaff(user?.role)} announcement={announcement.enabled ? announcement.text : null} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer currency={currency.code} currencies={currencies} contact={contact} note={typeof footerNote === "string" ? footerNote : ""} />
      <CookieConsent />
    </CurrencyProvider>
  );
}

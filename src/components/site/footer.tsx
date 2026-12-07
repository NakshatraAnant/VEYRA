import Link from "next/link";
import { FOOTER_LINKS, BRAND } from "@/lib/site";
import { Logo } from "./logo";
import { CurrencySelect } from "./currency-select";

export function Footer({ currency, currencies, contact, note }: { currency: string; currencies: { code: string }[]; contact: { email: string; hours: string; whatsapp: string }; note: string }) {
  return (
    <footer className="bg-onyx text-ivory/80 grain">
      <div className="container-luxe py-20">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo light />
            <p className="mt-6 max-w-sm font-serif text-2xl leading-snug text-ivory">{BRAND.philosophy}</p>
            <p className="mt-6 text-[13px] text-ivory/60">{BRAND.descriptor}</p>
            <div className="mt-8 space-y-1 text-[13px]">
              <p><a className="hover:text-champagne" href={`mailto:${contact.email}`}>{contact.email}</a></p>
              <p className="text-ivory/50">{contact.hours}</p>
              {contact.whatsapp ? <p><a className="hover:text-champagne" href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`} rel="noopener noreferrer" target="_blank">WhatsApp Concierge</a></p> : <p className="text-ivory/40">WhatsApp Concierge — pending configuration</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-8">
            {FOOTER_LINKS.map((col) => (
              <div key={col.title}>
                <p className="eyebrow text-champagne">{col.title}</p>
                <ul className="mt-5 space-y-3 text-[13.5px]">
                  {col.links.map(([l, h]) => <li key={h}><Link href={h} className="hover:text-ivory">{l}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t border-ivory/10 pt-8 text-[12px] text-ivory/50 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} VEYRA. {note}</p>
          <div className="flex items-center gap-5">
            <span>Ships within India · International via Concierge</span>
            <CurrencySelect current={currency} options={currencies} className="text-ivory/70" />
          </div>
        </div>
      </div>
    </footer>
  );
}

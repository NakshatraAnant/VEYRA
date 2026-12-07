export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <section className="grid min-h-[80vh] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-onyx lg:block"><img src="/media/categories/engagement-rings.svg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" /><div className="absolute bottom-12 left-12 max-w-sm text-ivory"><p className="eyebrow text-champagne">VEYRA</p><p className="mt-3 font-serif text-4xl leading-tight">Your wishlist, orders and commissions — in one place.</p></div></div>
      <div className="flex items-center justify-center px-5 py-16"><div className="w-full max-w-md">{children}</div></div>
    </section>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-ivory px-6 text-center">
      <div>
        <p className="eyebrow text-champagne-700">404</p>
        <h1 className="display mt-4 text-5xl md:text-6xl">This page could not be found</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] text-graphite">The piece or page you were looking for may have moved. Our Concierge can help you find it.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/" className="btn-primary">Return home</Link><Link href="/jewellery" className="btn-outline">Explore jewellery</Link><Link href="/concierge" className="btn-outline">Concierge</Link></div>
      </div>
    </main>
  );
}

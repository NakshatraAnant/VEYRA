export default function Loading() {
  return (
    <div className="container-luxe py-16" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-32 animate-pulse bg-ivory-200" />
      <div className="mt-4 h-10 w-80 max-w-full animate-pulse bg-ivory-200" />
      <div className="mt-12 grid grid-cols-2 gap-6 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i}><div className="aspect-[4/5] animate-pulse bg-ivory-200" /><div className="mt-3 h-3 w-3/4 animate-pulse bg-ivory-200" /></div>)}</div>
    </div>
  );
}

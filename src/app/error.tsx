"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-[70vh] place-items-center bg-ivory px-6 text-center">
      <div>
        <p className="eyebrow text-champagne-700">Something went wrong</p>
        <h1 className="display mt-4 text-4xl md:text-5xl">We could not complete that request</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] text-graphite">Please try again. If the problem continues, contact our Concierge{error.digest ? ` and quote reference ${error.digest}` : ""}.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><button onClick={reset} className="btn-primary">Try again</button><Link href="/" className="btn-outline">Return home</Link></div>
      </div>
    </main>
  );
}

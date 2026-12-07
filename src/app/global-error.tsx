"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en"><body style={{ fontFamily: "system-ui, sans-serif", background: "#f7f3ec", color: "#111", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
      <div style={{ textAlign: "center", padding: 24 }}>
        <p style={{ letterSpacing: "0.3em", fontSize: 12 }}>VEYRA</p>
        <h1 style={{ fontWeight: 400 }}>Something went wrong</h1>
        <button onClick={reset} style={{ marginTop: 16, padding: "12px 28px", background: "#111", color: "#fff", border: 0, cursor: "pointer" }}>Try again</button>
      </div>
    </body></html>
  );
}

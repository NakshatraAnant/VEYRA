import clsx from "clsx";

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", light ? "text-ivory" : "text-onyx", className)} aria-label="VEYRA">
      <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden className="text-champagne">
        <path d="M9 1l7.5 6.5L9 21 1.5 7.5 9 1z M1.5 7.5h15 M5.5 7.5L9 21l3.5-13.5 M5.5 7.5L9 1l3.5 6.5" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>
      <span className="font-serif text-[26px] font-normal tracking-[0.42em] leading-none pl-[0.42em]">VEYRA</span>
    </span>
  );
}

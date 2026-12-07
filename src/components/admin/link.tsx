import type { AnchorHTMLAttributes } from "react";

/**
 * Admin navigation uses plain anchors (full page loads) rather than client-side routing:
 * every admin view is session-checked and data-fresh on arrival, and navigation never
 * depends on a client router transition completing.
 */
export default function AdminLink({ prefetch: _prefetch, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
  return <a {...props} />;
}

"use client";
import { useEffect } from "react";

/** Navigate (full load, so session-aware layouts re-render) when an action returns redirectTo. Same-origin paths only. */
export function useRedirectOnSuccess(state: { ok?: boolean; redirectTo?: string } | null) {
  useEffect(() => {
    const to = state?.ok ? state.redirectTo : undefined;
    if (to && to.startsWith("/") && !to.startsWith("//")) window.location.assign(to);
  }, [state]);
}

"use client";
import { useEffect, useState } from "react";

/** True once the component has hydrated on the client. */
export function useHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

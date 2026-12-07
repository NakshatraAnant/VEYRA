"use client";
import { useEffect } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics";

export function Track({ event, props }: { event: AnalyticsEvent; props?: Record<string, unknown> }) {
  useEffect(() => { track(event, props); }, [event, props]);
  return null;
}

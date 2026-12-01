"use client";

import { useEffect, useState } from "react";
import type { Facility } from "./data";

const REFRESH_MS = 60_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFacility(value: unknown): value is Facility {
  if (!isRecord(value)) return false;
  const waitMin = value.waitMin;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.subtitle === "string" &&
    (value.type === "Emergency" || value.type === "UPCC") &&
    typeof value.audience === "string" &&
    (typeof waitMin === "number" || waitMin === null) &&
    typeof value.waitText === "string" &&
    typeof value.distanceKm === "number" &&
    typeof value.address === "string" &&
    typeof value.phone === "string" &&
    typeof value.hours === "string" &&
    typeof value.lastUpdated === "string" &&
    typeof value.lat === "number" &&
    typeof value.lng === "number" &&
    typeof value.open === "boolean"
  );
}

export function isFacilityList(value: unknown): value is Facility[] {
  return Array.isArray(value) && value.every(isFacility);
}

/**
 * Keeps facility wait times live in the browser by polling /api/facilities.
 *
 * The page HTML is ISR-cached for minutes, so the server-rendered `initial`
 * list can be a few minutes old. Instead of re-rendering the whole page on the
 * server (router.refresh -> ISR regeneration, which burned the Vercel Hobby
 * Active CPU quota), the client fetches the small JSON list. That endpoint sets
 * s-maxage=60, so the CDN answers nearly every poll and the function runs at
 * most about once a minute regardless of how many tabs are open.
 *
 * Fetches once on mount (to replace a stale prerender), every 60 s while the
 * tab is visible, and immediately when a hidden tab becomes visible again.
 */
export function useLiveFacilities(initial: Facility[]): Facility[] {
  const [live, setLive] = useState<Facility[] | null>(null);

  useEffect(() => {
    let stopped = false;
    let controller: AbortController | null = null;

    const refresh = async () => {
      if (document.visibilityState !== "visible") return;

      controller?.abort();
      controller = new AbortController();

      try {
        // no-store only bypasses the browser cache; the CDN still serves this
        // from its s-maxage cache.
        const response = await fetch("/api/facilities", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const payload = (await response.json()) as unknown;
        if (!stopped && isFacilityList(payload)) setLive(payload);
      } catch {
        // Keep the current snapshot if the refresh is aborted or temporarily fails.
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      controller?.abort();
    };
  }, []);

  return live ?? initial;
}

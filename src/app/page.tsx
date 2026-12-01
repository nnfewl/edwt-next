import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicFacilities } from "./facilities-db";
import { HomeSkeleton } from "./home-skeleton";
import { FALLBACK_LOCATION_ORIGIN } from "./location-types";
import { ERNowPageClient } from "./page-client";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// ISR window for the page shell. Live wait times come from the client polling
// /api/facilities (see use-live-facilities.ts), so a long window here costs no
// freshness. At 30 s this page regenerated up to ~2,900x/day and exhausted the
// Vercel Hobby Active CPU quota (account paused 2026-11-08).
export const revalidate = 300;

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "EDWT",
    url: "https://edwt.ca",
    description:
      "Live wait times for emergency departments and urgent care centres across the Lower Mainland, BC. Updated every 60 seconds from official BC health authority data.",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://edwt.ca/?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "EDWT",
    url: "https://edwt.ca",
    applicationCategory: "HealthApplication",
    operatingSystem: "Any",
    description:
      "Free real-time emergency department and urgent care wait time tracker for the Lower Mainland, British Columbia. Shows live wait times, physician counts, and patient volumes for 12+ hospitals and UPCCs. Data sourced from the official edwaittimes.ca feed every 60 seconds.",
    featureList:
      "Live wait times, GPS distance sorting, Interactive map, Historical analytics, Progressive Web App, 60-second refresh",
    areaServed: {
      "@type": "GeoCircle",
      geoMidpoint: { "@type": "GeoCoordinates", latitude: 49.2, longitude: -122.9 },
      geoRadius: "80000",
    },
    provider: {
      "@type": "Organization",
      name: "EDWT",
      url: "https://edwt.ca",
    },
  },
];

async function FacilitiesSection() {
  const facilities = await getPublicFacilities();

  return <ERNowPageClient facilities={facilities} initialOrigin={FALLBACK_LOCATION_ORIGIN} />;
}

export default function ERNowPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Suspense here (not a root loading.tsx) so the skeleton only ever
          shows for this route, never while navigating to /map or /analytics. */}
      <Suspense fallback={<HomeSkeleton />}>
        <FacilitiesSection />
      </Suspense>
    </>
  );
}

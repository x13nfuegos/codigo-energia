"use client";

import { Analytics } from "@vercel/analytics/next";

/** Vercel Analytics sin el back office: el trabajo del equipo no es tráfico del sitio. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(e) => (new URL(e.url).pathname.startsWith("/admin") ? null : e)} />;
}

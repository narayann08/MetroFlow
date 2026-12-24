/**
 * sitemap.ts: the site's one page, for search engines.
 */

import type { MetadataRoute } from "next"

// Vercel sets its own production address at build time; NEXT_PUBLIC_SITE_URL overrides it (own domain).
const VERCEL_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (VERCEL_HOST ? `https://${VERCEL_HOST}` : "http://localhost:3000")).replace(/\/$/, "")

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 }]
}

/**
 * sitemap.ts: every page of the site, for search engines.
 */

import type { MetadataRoute } from "next"
import { stations } from "@/lib/metro/metroData"
import { SITE_URL } from "@/lib/site"
import { stationPath } from "@/lib/station-pages"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/stations", "/timings", "/fares", ...Object.values(stations).map(stationPath)].map((path) => ({ url: `${SITE_URL}${path}` }))
}

/**
 * site.ts: the name and the words that describe the site. Change the name here and it changes
 * everywhere, but for lib/words, the README, package.json, the pictures with their texts and the
 * names under which a device keeps things (hooks/use-saved.ts).
 */

import type { Metadata } from "next"

export const SITE_NAME = "MetroFlow"

/** Who made it. */
export const MAKER = { name: "darbar.me", url: "https://darbar.me" }

/** Namecheap passes on what comes here (DEPLOYMENT.md). */
export const CONTACT = "metroflow@darbar.me"

/** What people type into a search comes first: a list of results cuts off the end. */
export const SITE_TITLE = `Ahmedabad metro map, timings and fares | ${SITE_NAME}`

export const SITE_DESCRIPTION =
  "Map of the Ahmedabad and Gandhinagar metro with the next trains at all 54 stations, first and last trains, and any trip with its times, changes and fare."

/** Where the site is. Vercel tells its own address while it builds; NEXT_PUBLIC_SITE_URL comes before it, for an own domain. */
const VERCEL_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (VERCEL_HOST ? `https://${VERCEL_HOST}` : "http://localhost:3002")).replace(/\/$/, "")

interface PageWords {
  /** "/fares": search engines take this address for the page, whatever stands behind it. */
  path: string
  /** Without the name of the site. */
  title?: string
  description?: string
}

/** What search engines and shared links show of a page. */
export function pageMetadata({ path, title, description = SITE_DESCRIPTION }: PageWords): Metadata {
  const full = title ? `${title} | ${SITE_NAME}` : SITE_TITLE
  // a page that says anything about its link has to name the picture (app/opengraph-image.png) too
  const image = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "MetroFlow: next trains, trips and fares of the Ahmedabad and Gandhinagar metro, beside its four lines" }
  return {
    ...(title && { title: full }), // the page with the map writes its own, because it changes
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "en_IN", siteName: SITE_NAME, url: path, title: full, description, images: [image] },
    twitter: { card: "summary_large_image", title: full, description, images: [image] },
  }
}

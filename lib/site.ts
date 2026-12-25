/**
 * site.ts: the name and the words that describe the site. Change the name here and it changes
 * everywhere, but for lib/words, the README, package.json, the pictures with their texts and the names under which a
 * device keeps things (hooks/use-saved.ts).
 */

export const SITE_NAME = "MetroFlow"

export const SITE_TITLE = `${SITE_NAME} | Ahmedabad metro: next trains, trips and fares`

export const SITE_DESCRIPTION =
  "The Ahmedabad and Gandhinagar metro on one map: the next trains at all 54 stations, trips with their times, changes and fares, and the trains where the timetable has them."

/** Where the site is. Vercel tells its own address while it builds; NEXT_PUBLIC_SITE_URL comes before it, for an own domain. */
const VERCEL_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (VERCEL_HOST ? `https://${VERCEL_HOST}` : "http://localhost:3002")).replace(/\/$/, "")

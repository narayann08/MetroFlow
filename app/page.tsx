/**
 * page.tsx: the whole metro on a map, with its trains moving by the timetable, the next trains at
 * any station, and a trip between any two (components/metro/metro-view.tsx).
 */

import type { Metadata } from "next"
import { MetroView } from "@/components/metro/metro-view"
import { SITE_NAME } from "@/lib/site"

/** Every station and trip has an address of its own, but for a search engine all of them are this one page. */
export const metadata: Metadata = { alternates: { canonical: "/" } }

export default function HomePage() {
  return (
    <>
      <noscript>
        <p className="p-4 text-base">{SITE_NAME} works out the times and draws the map with JavaScript, which is turned off in this browser.</p>
      </noscript>
      <MetroView />
    </>
  )
}

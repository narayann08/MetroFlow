/**
 * page.tsx: the whole metro on a map, with its trains moving by the timetable, the next trains at
 * any station, and a trip between any two (components/metro/metro-view.tsx).
 */

import { absolute, JsonLd } from "@/components/info/json-ld"
import { MetroView } from "@/components/metro/metro-view"
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site"

/** Every station and trip has a link of its own, but for a search engine all of them are this one page. */
export const metadata = pageMetadata({ path: "/" })

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@type": "WebSite",
          name: SITE_NAME,
          alternateName: ["MetroFlow Ahmedabad", new URL(SITE_URL).host],
          url: absolute("/"),
          description: SITE_DESCRIPTION,
          inLanguage: ["en", "gu", "hi"],
        }}
      />
      <noscript>
        <p className="p-4 text-base">{SITE_NAME} works out the times and draws the map with JavaScript, which is turned off in this browser.</p>
      </noscript>
      <MetroView />
    </>
  )
}

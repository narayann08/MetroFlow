/**
 * site-footer.tsx: what the site is, where its data comes from, and what it does with yours. The
 * credits are required: OpenStreetMap by its licence (ODbL), the planner by its own (MIT).
 */

import { SITE_NAME } from "@/lib/site"

const SOURCES = [
  { what: "Timetable and fares", href: "https://www.gujaratmetrorail.com", who: "Gujarat Metro (GMRC)" },
  { what: "Map, stations and track", href: "https://www.openstreetmap.org/copyright", who: "© OpenStreetMap contributors" },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="grid gap-x-12 gap-y-8 px-4 py-10 text-sm leading-6 sm:px-6 md:grid-cols-2 lg:max-w-[1100px]">
        <div className="max-w-[52ch] space-y-3 text-soft">
          <p>
            {SITE_NAME} is a personal project, and it can be wrong. Before a trip that matters, check the times at the station.
          </p>
          <p>There are no accounts, and nothing about you is saved. The nearest station is worked out on your own device.</p>
        </div>
        <dl className="space-y-2">
          {SOURCES.map(({ what, href, who }) => (
            <div key={href} className="flex flex-wrap gap-x-2">
              <dt className="text-soft">{what}:</dt>
              <dd>
                <a href={href} target="_blank" rel="noreferrer" className="link pointer-coarse:inline-block pointer-coarse:py-2.5">
                  {who}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </footer>
  )
}

/**
 * credits.tsx: where the data comes from. OpenStreetMap's licence (ODbL) requires its credit. They
 * stand in the guide, under "About MetroFlow", and under the pages that only say something.
 */

import type { Words } from "@/lib/words/en"

const SOURCES: { what: keyof Words["credits"]; href: string; who: string }[] = [
  { what: "times", href: "https://www.gujaratmetrorail.com", who: "Gujarat Metro (GMRC)" },
  { what: "map", href: "https://www.openstreetmap.org/copyright", who: "© OpenStreetMap contributors" },
  { what: "typeface", href: "https://github.com/EkType/Anek", who: "Anek by Ek Type, Open Font License" },
]

export function Credits({ names }: { names: Words["credits"] }) {
  return (
    <dl className="space-y-3 text-[15px] leading-6">
      {SOURCES.map(({ what, href, who }) => (
        <div key={href}>
          <dt className="text-soft">{names[what]}</dt>
          <dd>
            <a href={href} target="_blank" rel="noreferrer" className="link pointer-coarse:inline-block pointer-coarse:py-2">
              {who}
            </a>
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * page.tsx: when the metro starts and ends, line by line, and how often trains run.
 */

import Link from "next/link"
import { InfoPage, Section } from "@/components/info/info-page"
import { ABOUT_NOTE, ReachTable } from "@/components/info/line-parts"
import { LineTag } from "@/components/metro/line-tag"
import { LINE_IDS, LINES } from "@/lib/metro-lines"
import { stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { pageMetadata } from "@/lib/site"
import { howOften, linesAt } from "@/lib/station-pages"

export const metadata = pageMetadata({
  path: "/timings",
  title: "Ahmedabad metro timings: first and last trains",
  description: "When the Ahmedabad and Gandhinagar metro starts and ends: the first and the last train from both ends of all four lines, and how often trains run on weekdays, Saturdays and Sundays.",
})

/** From both ends of a line. */
const reachesOf = (line: (typeof LINE_IDS)[number]) =>
  [lineStations[line][0], lineStations[line].at(-1)!].flatMap((id) => {
    const from = stations[id]
    return linesAt(from)
      .find((at) => at.line === line)!
      .reaches.map((reach) => ({ ...reach, from }))
  })

export default function TimingsPage() {
  return (
    <InfoPage
      section="/timings"
      title="Ahmedabad metro timings"
      intro="The first trains leave a little after 6 am, and the last ones at about 11 pm. To Gandhinagar and GIFT City the last train is much earlier."
      actions={
        <Link href="/" className="btn btn-secondary">
          Next trains now
        </Link>
      }
    >
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {LINE_IDS.map((line) => (
          <Section key={line} title={<LineTag line={line} className="px-2 leading-[30px]" />}>
            <ReachTable caption={`First and last trains of the ${LINES[line].name}`} reaches={reachesOf(line)} />
            <h3 className="text-lg font-semibold">How often trains run</h3>
            <ul className="mt-1! space-y-1 text-base">
              {howOften(line).map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
          </Section>
        ))}
      </div>
      <div className="mt-12 max-w-[62ch] space-y-3 text-base">
        <p>{ABOUT_NOTE}</p>
        <p>After a match in Motera, GMRC sometimes runs extra trains until later at night and announces them shortly before. They are not in these times.</p>
        <p>
          The first and the last trains at a stop on the way are on the page of{" "}
          <Link href="/stations" className="link">
            that station
          </Link>
          .
        </p>
      </div>
    </InfoPage>
  )
}

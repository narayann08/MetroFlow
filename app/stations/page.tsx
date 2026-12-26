/**
 * page.tsx: all stations, line by line. Each leads to its own page.
 */

import { InfoPage, Section } from "@/components/info/info-page"
import { StationLink } from "@/components/info/line-parts"
import { LineTag } from "@/components/metro/line-tag"
import { LINE_IDS, LINES } from "@/lib/metro-lines"
import { stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { pageMetadata } from "@/lib/site"

export const metadata = pageMetadata({
  path: "/stations",
  title: "Ahmedabad metro stations: all 54, line by line",
  description: "All 54 stations of the Ahmedabad and Gandhinagar metro in order: Blue Line, Red Line, Yellow Line and Purple Line, with timings, fares and places near each one.",
})

export default function StationsPage() {
  return (
    <InfoPage section="/stations" title="Ahmedabad metro stations" intro="The metro of Ahmedabad and Gandhinagar has 54 stations on four lines. Choose one for its first and last trains, the fare to every other station, and places near it.">
      <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {LINE_IDS.map((line) => {
          const stops = lineStations[line].map((id) => stations[id])
          return (
            <Section key={line} title={<LineTag line={line} className="px-2 leading-[30px]" />}>
              <p className="text-base text-soft">
                {stops.length} stations, {stops[0].name} to {stops.at(-1)!.name}
              </p>
              <ol className="border-t border-border">
                {stops.map((station) => (
                  <li key={station.id} className="border-b border-border">
                    <StationLink station={station} className="block pt-[11px] pb-2 text-base font-medium hover:text-accent" />
                    {station.lines.length > 1 && (
                      <p className="-mt-1 pb-2 text-sm text-soft">
                        Change to the{" "}
                        {station.lines
                          .filter((other) => other !== line)
                          .map((other) => LINES[other].name)
                          .join(" and ")}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </Section>
          )
        })}
      </div>
    </InfoPage>
  )
}

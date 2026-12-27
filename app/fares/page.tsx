/**
 * page.tsx: what the metro costs, with some trips that many people make. Every fare from a station
 * is on the page of that station.
 */

import Link from "next/link"
import { InfoPage, Section } from "@/components/info/info-page"
import { StationLink, text } from "@/components/info/line-parts"
import { LineTag } from "@/components/metro/line-tag"
import { rupees, withCard } from "@/lib/format"
import { fareBetween } from "@/lib/guide"
import { LINE_IDS } from "@/lib/metro-lines"
import { metroPath } from "@/lib/metro-link"
import { metroTrip } from "@/lib/metro-trip"
import { stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { pageMetadata } from "@/lib/site"

const all = Object.values(stations)
const fares = all.flatMap((from) => all.filter((to) => to !== from).map((to) => fareBetween(from, to)))
const [least, most] = [Math.min(...fares), Math.max(...fares)]

export const metadata = pageMetadata({
  path: "/fares",
  title: `Ahmedabad metro fares: ${rupees(least)} to ${rupees(most)}`,
  description: `What a trip on the Ahmedabad and Gandhinagar metro costs: ${rupees(least)} to ${rupees(most)}, and 10% less with a card. Fares and travel times of well-known trips, and every fare from all 54 stations.`,
})

const TRIPS = [
  ["thaltej_gam", "vastral_gam"],
  ["apmc", "motera_stadium"],
  ["kalupur", "thaltej"],
  ["kalupur", "motera_stadium"],
  ["old_high_court", "motera_stadium"],
  ["paldi", "gujarat_university"],
  ["kalupur", "mahatma_mandir"],
  ["paldi", "akshardham"],
  ["old_high_court", "gift_city"],
  ["sabarmati_railway_station", "gift_city"],
]
/** With a change, the minutes of a trip differ from train to train. These are the ones at noon on a Monday. */
const NOON = ["2026-12-28", "12:00"] as const

export default function FaresPage() {
  return (
    <InfoPage
      section="/fares"
      title="Ahmedabad metro fares"
      intro={`A trip costs ${rupees(least)} to ${rupees(most)}, by how far you go. One ticket is enough for the whole trip, also when you change trains.`}
      actions={
        <Link href={metroPath({ view: "trip" })} className="btn btn-secondary">
          Fare of any trip
        </Link>
      }
    >
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
        <Section title="Well-known trips">
          <table className="readout w-full text-left text-base">
            <caption className="sr-only">Fares and travel times of well-known trips</caption>
            <thead>
              <tr className="border-b border-border text-sm text-soft">
                <th scope="col" className="py-2 font-normal">
                  Trip
                </th>
                <th scope="col" className="w-14 py-2 text-right font-normal">
                  Fare
                </th>
                <th scope="col" className="w-[70px] py-2 text-right font-normal">
                  By card
                </th>
              </tr>
            </thead>
            <tbody>
              {TRIPS.map(([from, to]) => {
                const { fare, minutes } = metroTrip(from, to, ...NOON)!
                return (
                  <tr key={`${from} ${to}`} className="border-b border-border align-baseline">
                    <th scope="row" className="py-2 pr-2 font-medium">
                      <Link href={metroPath({ from, to })} prefetch={false} className="link">
                        {stations[from].name} to {stations[to].name}
                      </Link>
                      <span className="block text-sm font-normal text-soft">about {text.minutes(minutes)}</span>
                    </th>
                    <td className="py-2 text-right font-semibold">{rupees(fare)}</td>
                    <td className="py-2 text-right font-semibold">{rupees(withCard(fare))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="text-sm text-soft">The minutes are those at noon, from leaving to getting there. With a change they depend on the train. The other way costs the same.</p>
        </Section>
        <Section title="Cards and tokens">
          <div className="max-w-[62ch] space-y-3 text-base">
            <p>With a National Common Mobility Card every fare is 10% lower, and you save the queue for a token.</p>
            <p>With a token, keep it until the end: the gate takes it when you leave the station.</p>
            <p>Fares are Gujarat Metro&apos;s (GMRC). They depend only on the two stations, not on the hour or the day.</p>
          </div>
        </Section>
      </div>
      <div className="mt-12">
        <Section title="Every fare from a station">
          <dl className="space-y-5">
            {LINE_IDS.map((line) => (
              <div key={line}>
                <dt>
                  <LineTag line={line} />
                </dt>
                <dd className="mt-2 flex flex-wrap gap-x-4 text-base">
                  {lineStations[line].map((id) => (
                    <StationLink key={id} station={stations[id]} className="link py-1.5" />
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </InfoPage>
  )
}

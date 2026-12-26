/**
 * page.tsx: one station: its first and last trains, the fare to every other station and what is
 * near it. The next trains, which change with every minute, are on the page with the map.
 */

import Link from "next/link"
import { InfoPage, Section } from "@/components/info/info-page"
import { absolute, JsonLd } from "@/components/info/json-ld"
import { ABOUT_NOTE, LinkBand, ReachTable, StationLink, text } from "@/components/info/line-parts"
import { rupees, withCard } from "@/lib/format"
import { faresFrom, nearAirport } from "@/lib/guide"
import { LINES } from "@/lib/metro-lines"
import { metroPath } from "@/lib/metro-link"
import { stations, type Station } from "@/lib/metro/metroData"
import { PARKING } from "@/lib/parking"
import { placesNear } from "@/lib/places"
import { pageMetadata } from "@/lib/site"
import { howOften, linesAt, slugOf, stationBySlug, stationPath, type LineAtStation } from "@/lib/station-pages"

const PLACES_SHOWN = 8

interface PageProps {
  params: Promise<{ station: string }>
}

/** All 54 are made when the site is built. Any other address is "not found". */
export const dynamicParams = false
export const generateStaticParams = () => Object.values(stations).map((station) => ({ station: slugOf(station) }))

const joined = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0])
const linesOf = (lines: LineAtStation[]) => joined(lines.map(({ line }) => LINES[line].name))

export async function generateMetadata({ params }: PageProps) {
  const station = stationBySlug((await params).station)!
  const near = placesNear(station.id, 2).map(({ place }) => place.name)
  return pageMetadata({
    path: stationPath(station),
    title: `${station.name} metro station: timings and fares`,
    description: `${station.name} on the ${linesOf(linesAt(station))} of the Ahmedabad metro: first and last trains, how often they run, and the fare to every station.${near.length ? ` Near ${joined(near)}.` : ""}`,
  })
}

/** "Paldi is on the Red Line, between Shreyas and Gandhigram." */
function whereItIs(station: Station, lines: LineAtStation[]): string {
  if (lines.length > 1) return `At ${station.name} you can change between the ${linesOf(lines)} of the Ahmedabad and Gandhinagar metro.`
  const [{ before, after }] = lines
  const beside = before && after ? `between ${before.name} and ${after.name}` : `at the end of the line, after ${(before ?? after)!.name}`
  return `${station.name} is on the ${linesOf(lines)} of the Ahmedabad and Gandhinagar metro, ${beside}.`
}

/** What the guide says about a few of the stations. */
function notesFor(station: Station): string[] {
  const { id } = station
  const airport = nearAirport(4).find((near) => near.station.id === id)
  return [
    ...(id === "old_high_court" || id === "koteshwar_road" || id === "gnlu" ? [text.changing[id], text.changing.note] : []),
    ...(id === "gnlu" || id === "gift_city" || id === "pdpu" ? text.gift : []),
    ...(id === "motera_stadium" ? text.stadium : []),
    ...(airport ? [`The metro doesn't go to Ahmedabad's airport. ${station.name} is one of the stations nearest to it, ${text.distance(airport.metres)} away in a straight line. From there, take a cab or an auto.`] : []),
    ...(PARKING[id] ? [`${text.parking[PARKING[id]]}. We have not checked this, so ask at the station before you count on a space.`] : []),
  ]
}

export default async function StationPage({ params }: PageProps) {
  const station = stationBySlug((await params).station)!
  const lines = linesAt(station)
  const places = placesNear(station.id, PLACES_SHOWN)
  const notes = notesFor(station)
  const [latitude, longitude] = station.coordinates
  return (
    <InfoPage
      section="/stations"
      title={`${station.name} metro station`}
      names={
        <p className="mt-2 flex flex-wrap gap-x-4 text-lg">
          <span lang="gu">{station.nameGu}</span>
          <span lang="hi">{station.nameHi}</span>
        </p>
      }
      intro={whereItIs(station, lines)}
      actions={
        <>
          <Link href={metroPath({ station: station.id })} className="btn btn-secondary">
            Next trains now
          </Link>
          <Link href={metroPath({ from: station.id })} className="btn btn-on-ink">
            Trip from here
          </Link>
        </>
      }
    >
      <JsonLd
        data={{
          "@graph": [
            {
              "@type": "SubwayStation",
              name: `${station.name} metro station`,
              alternateName: [station.nameGu, station.nameHi].filter(Boolean),
              url: absolute(stationPath(station)),
              geo: { "@type": "GeoCoordinates", latitude, longitude },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Stations", item: absolute("/stations") },
                { "@type": "ListItem", position: 2, name: station.name, item: absolute(stationPath(station)) },
              ],
            },
          ],
        }}
      />
      {/* on a phone the fares come second, on a wide screen they stand beside the rest */}
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        <Section title="First and last trains">
          {lines.map(({ line, before, after, reaches }) => (
            <div key={line} className="space-y-2 pb-2">
              <LinkBand line={line} before={before} after={after} />
              <ReachTable caption={`First and last ${LINES[line].name} trains from ${station.name}`} reaches={reaches} />
              <ul className="pt-1 text-base">
                {howOften(line).map((sentence) => (
                  <li key={sentence}>{sentence}</li>
                ))}
              </ul>
            </div>
          ))}
          <p className="max-w-[62ch] text-sm text-soft">{ABOUT_NOTE}</p>
        </Section>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Section title={`Fares from ${station.name}`}>
            <dl className="border-t border-border">
              {faresFrom(station).map(({ fare, stations: group }) => (
                <div key={fare} className="flex gap-4 border-b border-border py-2.5">
                  <dt className="readout w-12 shrink-0 text-lg font-semibold">{rupees(fare)}</dt>
                  <dd className="text-base">
                    {group.map((other, index) => (
                      <span key={other.id}>
                        {index > 0 && ", "}
                        <StationLink station={other} className="hover:text-accent hover:underline" />
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-soft">With a National Common Mobility Card every fare is 10% lower, {rupees(withCard(10))} instead of {rupees(10)} for example.</p>
          </Section>
        </div>
        <div className="space-y-10">
          {places.length > 0 && (
            <Section title={`Near ${station.name} station`}>
              <ul className="readout border-t border-border text-base">
                {places.map(({ place, metres }) => (
                  <li key={place.id} className="flex justify-between gap-4 border-b border-border py-2">
                    <span className="min-w-0">{place.name}</span>
                    <span className="shrink-0 text-soft">{text.distance(metres)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-soft">In a straight line, so the way there is longer.</p>
            </Section>
          )}
          {notes.length > 0 && (
            <Section title="Good to know">
              <div className="max-w-[62ch] space-y-3 text-base">
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </InfoPage>
  )
}

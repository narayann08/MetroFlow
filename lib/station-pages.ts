/**
 * station-pages.ts: what the pages about the stations, the timings and the fares say
 * (app/stations, app/timings, app/fares).
 *
 * Why they exist: the page with the map works its times out in the browser, for this very minute,
 * so a search engine finds almost no text on it. These pages are made when the site is built. They
 * only have what is the same on every day.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { clock, NBSP, toTime } from "./format"
import type { DayKind } from "./guide"
import { blueLineEvery, lineEvery } from "./metro-frequency"
import { LINE_IDS, type LineId } from "./metro-lines"
import { isAboutTrain, minuteAt } from "./metro-trip"
import { stations, type Station } from "./metro/metroData"
import { lineStations } from "./metro/segmentTimings"
import { schedulesByStation } from "./metro/timetable"

/** "S P Stadium" -> "s-p-stadium" */
export const slugOf = (station: Station) => station.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
export const stationPath = (station: Station) => `/stations/${slugOf(station)}`
export const stationBySlug = (slug: string) => Object.values(stations).find((station) => slugOf(station) === slug)

export interface Reach {
  /** A station where trains end. */
  to: Station
  /** The first and the last train of the day that gets there without a change, "HH:MM". */
  first: string
  last: string
  /** GMRC prints no time for it, ours is worked out, so say "about". */
  isFirstAbout: boolean
  isLastAbout: boolean
}

/**
 * The first and the last train from a station by way of the very next one, `nextId`, for each place
 * where such trains end, the one that most of them reach first. Not every train goes all the way: after the last one to
 * Mahatma Mandir there are some that end at Koteshwar Road.
 */
export function firstAndLast(stationId: string, nextId: string, kind: DayKind = "Mon-Fri"): Reach[] {
  const trains = (schedulesByStation.get(stationId) ?? [])
    .filter((train) => (!train.dayType || train.dayType === kind) && train.stations[train.stations.indexOf(stationId) + 1] === nextId)
    .sort((a, b) => minuteAt(a, stationId) - minuteAt(b, stationId))
  const ends = [...new Set(trains.map((train) => train.stations.at(-1)!))]
  return ends
    .map((end) => {
      const going = trains.filter((train) => train.stations.includes(end))
      const [first, last] = [going[0], going.at(-1)!]
      const reach = {
        to: stations[end],
        first: toTime(minuteAt(first, stationId)),
        last: toTime(minuteAt(last, stationId)),
        isFirstAbout: isAboutTrain(first.id),
        isLastAbout: isAboutTrain(last.id),
      }
      return { reach, trains: going.length }
    })
    .sort((a, b) => b.trains - a.trains)
    .map(({ reach }) => reach)
}

export interface LineAtStation {
  line: LineId
  /** The stations on both sides. A line that ends here has only one. */
  before: Station | null
  after: Station | null
  reaches: Reach[]
}

export function linesAt(station: Station): LineAtStation[] {
  return LINE_IDS.filter((line) => lineStations[line].includes(station.id)).map((line) => {
    const ids = lineStations[line]
    const index = ids.indexOf(station.id)
    const [before, after] = [stations[ids[index - 1]] ?? null, stations[ids[index + 1]] ?? null]
    return { line, before, after, reaches: [after, before].flatMap((next) => (next ? firstAndLast(station.id, next.id) : [])) }
  })
}

const at = (hour: number) => hour * 60

function frequency(line: LineId): string[] {
  if (line === "blue") {
    const every = (kind: DayKind, hour: number) => blueLineEvery(kind, at(hour))
    return [
      `Monday to Friday: every ${every("Mon-Fri", 9)} minutes from 8 to 11 am and from 5 to 8 pm, every ${every("Mon-Fri", 12)} at other hours.`,
      `Saturday: every ${every("Saturday", 9)} minutes in the same hours, every ${every("Saturday", 12)} at others.`,
      `Sunday: every ${every("Sunday", 9)} minutes.`,
      `Before 7 am and after 10 pm, on every day: every ${every("Sunday", 6)} minutes.`,
    ]
  }
  const every = (hour: number) => lineEvery(line, "Mon-Fri", at(hour))!.every
  if (line === "red") return [`Every ${every(12)} minutes, and every ${every(22.5)} after 10 pm. About every second train goes on to Gandhinagar.`]
  if (line === "green") {
    const last = (from: string, next: string) => clock(firstAndLast(from, next).map((reach) => reach.last).sort().at(-1)!)
    return [
      `About every ${every(12)} minutes until 8:15 pm, and about every ${every(7)} before 8 am.`,
      `One more train leaves Mahatma Mandir at ${last("mahatma_mandir", "sector_24")}, and one Koteshwar Road at ${last("koteshwar_road", "vishwakarma_college")}.`,
    ]
  }
  return ["Only 8 trains a day each way: in the morning, and from about 4 to 7 pm. In between GMRC runs a bus from GNLU."]
}

/** How often trains run on a line, a sentence for each part of the week or of the day. "11 am" stays on one line. */
export const howOften = (line: LineId) => frequency(line).map((sentence) => sentence.replace(/ (?=[ap]m\b)/g, NBSP))

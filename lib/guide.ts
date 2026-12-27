/**
 * guide.ts: the figures of the guide: what every trip from a station costs, the first and the
 * last trains of a line, and the stations nearest to the airport.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { addDays } from "./dates"
import { blueLineEvery } from "./metro-frequency"
import type { LineId } from "./metro-lines"
import { metresTo, type NearStation } from "./metro-nearest"
import { leavesAbout, metroTrip } from "./metro-trip"
import { stations, type Station } from "./metro/metroData"
import { calculateFare, getDayType } from "./metro/routePlanner"
import { lineStations } from "./metro/segmentTimings"

export const fareBetween = (from: Station, to: Station) => calculateFare(from.id, to.id)

/** Every other station by its fare from this one, the cheapest first. */
export function faresFrom(from: Station): { fare: number; stations: Station[] }[] {
  const byFare = new Map<number, Station[]>()
  for (const to of Object.values(stations)) {
    if (to.id !== from.id) byFare.set(fareBetween(from, to), [...(byFare.get(fareBetween(from, to)) ?? []), to])
  }
  return [...byFare].sort(([a], [b]) => a - b).map(([fare, group]) => ({ fare, stations: group }))
}

export const DAY_KINDS = ["Mon-Fri", "Saturday", "Sunday"] as const
export type DayKind = (typeof DAY_KINDS)[number]

export const dayKindOf = (date: string) => getDayType(new Date(`${date}T12:00:00Z`)) as DayKind

export interface LineHours {
  /** Where these trains start, and the time of the first and the last one, "HH:MM". */
  from: Station
  first: string
  last: string
  /** GMRC prints no time for it, ours is worked out, so say "about". */
  isFirstAbout: boolean
  isLastAbout: boolean
}

/** The first and the last train from both ends of a line, on the next such day from `today` on. */
export function lineHours(line: LineId, kind: DayKind, today: string): LineHours[] {
  const date = [0, 1, 2, 3, 4, 5, 6].map((days) => addDays(today, days)).find((day) => dayKindOf(day) === kind)!
  const ids = lineStations[line]
  const ends = [
    [ids[0], ids[1]],
    [ids[ids.length - 1], ids[ids.length - 2]],
  ]
  return ends.flatMap(([from, next]) => {
    const trip = metroTrip(from, next, date, "00:00")
    return trip?.last ? [{ from: stations[from], first: trip.next[0], last: trip.last, isFirstAbout: leavesAbout(trip.ways[0]), isLastAbout: trip.isLastAbout }] : []
  })
}

/** GMRC's chart for the Blue Line on a kind of day: from this hour on, a train every so many minutes. */
export function blueLineHours(kind: DayKind): { from: string; until: string; every: string }[] {
  const parts: { from: string; until: string; every: string }[] = []
  for (let hour = 6; hour < 23; hour++) {
    const every = blueLineEvery(kind, hour * 60)
    const [from, until] = [hour, hour + 1].map((at) => `${String(at).padStart(2, "0")}:00`)
    const before = parts.at(-1)
    if (before?.every === every) before.until = until
    else parts.push({ from, until, every })
  }
  return parts
}

/** Sardar Vallabhbhai Patel International Airport, between its two terminals. */
const AIRPORT = { lat: 23.0733, lon: 72.622 }

/** The stations nearest to the airport, in a straight line. */
export function nearAirport(most: number): NearStation[] {
  return Object.values(stations)
    .map((station) => ({ station, metres: metresTo(station, AIRPORT.lat, AIRPORT.lon) }))
    .sort((a, b) => a.metres - b.metres)
    .slice(0, most)
}

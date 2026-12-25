/**
 * metro-meet.ts: two people who start at different stations and want to ride together: where the
 * second one gets on the first one's train, and when to leave for that.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { addMinutes } from "./format"
import { metroTripBy, stopsOfTrain, timeOfTrain, withTrain, type MetroLeg, type MetroTrip } from "./metro-trip"
import { stations, type Station } from "./metro/metroData"

export interface Meeting {
  /** Where the second one starts. */
  start: Station
  /** Where both are on the platform, and when the train leaves there. */
  station: Station
  time: string
  /** Stops from there to the end of the trip, a change included. */
  stops: number
  /** How the second one gets there. Null for someone who starts at that station. */
  trip: MetroTrip | null
}

/** Minutes to be there before the train: the times of the Blue Line are only estimates. */
const EARLY = 3

/** A platform of the ride, the train that leaves from it, and the stations the ride still comes to. */
interface Platform extends Pick<Meeting, "station" | "time" | "stops"> {
  trainId: string
  later: string[]
}

/** Every platform of the ride where someone can still get on: the start, and each stop but the last of each train. */
function platforms(fromId: string, legs: MetroLeg[]): Platform[] {
  const way = [fromId, ...legs.flatMap((leg) => leg.stops.map(({ id }) => id))]
  let at = 0
  return legs.flatMap((leg) =>
    [leg.departs, ...leg.times.slice(0, -1)].map((time) => {
      const later = way.slice(++at)
      return { station: stations[way[at - 1]], time, stops: later.length, trainId: leg.trainId, later }
    }),
  )
}

/**
 * The best platform to meet on, for someone who starts at `myId` on the same day, after `now`: the
 * one for which they can leave latest. "end" when their way leads through the end of the trip
 * anyway, and null when no platform can be reached in time.
 */
export function meetOnTrain(myId: string, fromId: string, legs: MetroLeg[], date: string, now: string): Meeting | "end" | null {
  const start = stations[myId]
  const ahead = platforms(fromId, legs).filter(({ time }) => time >= now)
  if (legs.at(-1)!.stops.at(-1)!.id === myId) return "end"

  // they start on the way, or one of the trains comes past them before the first one gets on
  const mine = ahead.find(({ station }) => station.id === myId)
  if (mine) return { start, station: mine.station, time: mine.time, stops: mine.stops, trip: null }
  const same = ahead.find(({ trainId, station }) => {
    const ids = stopsOfTrain(trainId)
    return ids.includes(myId) && ids.indexOf(myId) < ids.indexOf(station.id) && timeOfTrain(trainId, myId) >= now
  })
  if (same) return { start, station: start, time: timeOfTrain(same.trainId, myId), stops: same.stops, trip: null }

  const reached = ahead.flatMap(({ station, time, stops, later }) => {
    const trip = metroTripBy(myId, station.id, date, addMinutes(time, -EARLY), now)
    if (!trip) return []
    // nobody rides past a later platform of the trip only to come back to it
    const isDetour = trip.legs.some((leg) => leg.stops.some(({ id }) => later.includes(id)))
    return [{ isDetour, meeting: { start, station, time, stops, trip: withTrain(trip, trip.best) } }]
  })
  const sensible = reached.filter(({ isDetour }) => !isDetour).map(({ meeting }) => meeting)
  if (sensible.length === 0) return reached.length > 0 ? "end" : null
  return sensible.reduce((best, next) => (next.trip.legs[0].departs > best.trip.legs[0].departs ? next : best))
}

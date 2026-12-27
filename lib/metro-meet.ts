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
  /** Where the second one gets on the first one's train, and when it leaves there. */
  station: Station
  time: string
  /** Both wait on that platform. Otherwise one of them is in the train already when the other one gets on. */
  isOnPlatform: boolean
  /** Stops from there to the end of the trip, a change included. */
  stops: number
  /** How the second one gets there. Null for someone who starts at that station. */
  trip: MetroTrip | null
}

/** Minutes to be there before the train: the times of the Blue Line are only estimates. */
const EARLY = 3

/** A platform where the train stops, the train that leaves from it, and the stations it still comes to. */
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

/** The stops of the first train before the ride: whoever gets on there is in it when the first one comes. */
function platformsBefore(fromId: string, legs: MetroLeg[]): Platform[] {
  const [{ stops, later, trainId }] = platforms(fromId, legs)
  const before = stopsOfTrain(trainId)
  const way = before.slice(0, before.indexOf(fromId))
  return way.map((id, index) => ({ station: stations[id], time: timeOfTrain(trainId, id), stops, trainId, later: [...way.slice(index + 1), fromId, ...later] }))
}

/**
 * The best platform to meet on, for someone who starts at `myId` on the same day, after `now`: the
 * one for which they can leave latest. When they can't be at any of them in time, a stop where the
 * same train comes past earlier. "end" when their way leads through the end of the trip anyway, and
 * null when they can't get on this train.
 */
export function meetOnTrain(myId: string, fromId: string, legs: MetroLeg[], date: string, now: string): Meeting | "end" | null {
  const start = stations[myId]
  const ahead = platforms(fromId, legs).filter(({ time }) => time >= now)
  if (legs.at(-1)!.stops.at(-1)!.id === myId) return "end"

  // they start on the way, or one of the trains comes past them before the first one gets on
  const mine = ahead.find(({ station }) => station.id === myId)
  if (mine) return { start, station: mine.station, time: mine.time, isOnPlatform: false, stops: mine.stops, trip: null }
  const same = ahead.find(({ trainId, station }) => {
    const ids = stopsOfTrain(trainId)
    return ids.includes(myId) && ids.indexOf(myId) < ids.indexOf(station.id) && timeOfTrain(trainId, myId) >= now
  })
  if (same) return { start, station: start, time: timeOfTrain(same.trainId, myId), isOnPlatform: false, stops: same.stops, trip: null }

  let isReached = false
  for (const isOnPlatform of [true, false]) {
    const reached = (isOnPlatform ? ahead : platformsBefore(fromId, legs)).flatMap(({ station, time, stops, later }) => {
      const trip = metroTripBy(myId, station.id, date, addMinutes(time, -EARLY), now)
      if (!trip) return []
      isReached = true
      // nobody rides past a later platform of the trip only to come back to it
      const isDetour = trip.legs.some((leg) => leg.stops.some(({ id }) => later.includes(id)))
      return isDetour ? [] : [{ start, station, time, isOnPlatform, stops, trip: withTrain(trip, trip.best) }]
    })
    if (reached.length > 0) return reached.reduce((best, next) => (next.trip.legs[0].departs > best.trip.legs[0].departs ? next : best))
  }
  return isReached ? "end" : null
}

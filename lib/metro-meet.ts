/**
 * metro-meet.ts: two people who start at different stations and want to ride together: where the
 * second one gets on the first one's train, and when to leave for that.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { addMinutes } from "./format"
import { metroTripBy, withTrain, type MetroLeg, type MetroTrip } from "./metro-trip"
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

/** Every platform of the ride where someone can still get on: the start, and each stop but the last of each train. */
function platforms(fromId: string, legs: MetroLeg[]): Omit<Meeting, "trip" | "start">[] {
  let start = fromId
  let ahead = legs.reduce((sum, leg) => sum + leg.stops.length, 0)
  return legs.flatMap((leg) => {
    const ids = [start, ...leg.stops.map((stop) => stop.id)]
    const times = [leg.departs, ...leg.times]
    start = ids[ids.length - 1]
    return ids.slice(0, -1).map((id, index) => ({ station: stations[id], time: times[index], stops: ahead-- }))
  })
}

/**
 * The best platform to meet on, for someone who starts at `myId` on the same day, after `now`: the
 * one for which they can leave latest. Null when none can be reached in time, and for someone who
 * starts where the trip ends.
 */
export function meetOnTrain(myId: string, fromId: string, legs: MetroLeg[], date: string, now: string): Meeting | null {
  if (legs.at(-1)!.stops.at(-1)!.id === myId) return null
  const start = stations[myId]
  const ahead = platforms(fromId, legs).filter(({ time }) => time > now)
  const mine = ahead.find(({ station }) => station.id === myId)
  if (mine) return { ...mine, start, trip: null }
  const reached = ahead.flatMap((platform) => {
    const trip = metroTripBy(myId, platform.station.id, date, addMinutes(platform.time, -EARLY))
    return trip && trip.next[trip.best] > now ? [{ ...platform, start, trip: withTrain(trip, trip.best) }] : []
  })
  const leaves = (meeting: Meeting) => meeting.trip!.legs[0].departs
  return reached.reduce<Meeting | null>((best, next) => (!best || leaves(next) > leaves(best) ? next : best), null)
}

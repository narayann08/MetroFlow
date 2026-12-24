/**
 * metro-crowd.ts: how full a train usually is where someone gets on. Nobody publishes counts, so
 * this is a guess from the line, the hour and the place on the way, and the page calls it one.
 *
 * MIT licence, see metro/LICENSE.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { getDayType } from "./metro/routePlanner"
import { trainSchedules } from "./metro/timetable"

export type Crowd = "quiet" | "some" | "full"

const trainsById = new Map(trainSchedules.map((train) => [train.id, train]))
const isBetween = (value: number, from: number, to: number) => value >= from && value < to

/** The part of the way in the middle of the city, before the ends of the line empty the train. */
function byPlace(stops: string[], here: number, hour: number, isRush: boolean): Crowd {
  const court = stops.indexOf("old_high_court")
  const gnlu = stops.indexOf("gnlu")
  const [start, end] = [stops[0], stops[stops.length - 1]]
  // offices in GIFT City: there in the morning, back in the evening
  if (end === "gift_city" && hour < 12) return here > court ? "full" : "some"
  if (start === "gift_city" && hour >= 15) return here <= court ? "full" : "some"
  // the long trains between Ahmedabad and Gandhinagar are the only ones without a change
  if (gnlu !== -1 && court !== -1) return isBetween(here, Math.min(court, gnlu), Math.max(court, gnlu) + 1) ? "full" : "some"
  const share = here / (stops.length - 1)
  if (stops.includes("kalupur")) return isBetween(share, 0.3, 0.7) && isRush ? "full" : isBetween(share, 0.2, 0.8) ? "some" : "quiet"
  return isRush ? "some" : "quiet"
}

/** How full this train usually is when it leaves this station, on this day. Null for a train that isn't in the timetable. */
export function usualCrowd(trainId: string, stationId: string, date: string, time: string): Crowd | null {
  const stops = trainsById.get(trainId)?.stations
  const here = stops?.indexOf(stationId) ?? -1
  if (!stops || here === -1) return null
  const isWeekday = getDayType(new Date(`${date}T12:00:00Z`)) === "Mon-Fri"
  const hour = Number(time.slice(0, 2))
  const isRush = isWeekday && (isBetween(hour, 8, 11) || isBetween(hour, 17, 20)) // GMRC's own rush hours
  if (here <= 1 || stops.length - 1 - here <= 2) return "quiet" // it has just started, or is almost at its end
  const crowd = byPlace(stops, here, hour, isRush)
  return crowd === "full" && !isWeekday ? "some" : crowd
}

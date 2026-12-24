/**
 * metro-gmrc-trains.ts: the trains that GMRC prints no times for, worked out from its chart of
 * how often they run: the whole Blue Line, and the Red Line's short trains after 10 pm.
 *
 * Why it exists: the copied timetable has them too, but not as in GMRC's chart (every 7 minutes
 * instead of 5 to 6 in the Blue Line's rush, every 12 instead of 20 on the late Red Line).
 * lib/metro/timetable.ts passes its trains through here, so the map, the boards and the trips
 * all use the same ones. They are good estimates, not GMRC's times: say "about" on the Blue Line.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { blueLineEvery } from "./metro-frequency"
import type { TrainSchedule } from "./metro/timetable"

const DAY_TYPES = ["Mon-Fri", "Saturday", "Sunday"]
/** Where the chart changes how often Blue Line trains run. The first one leaves both ends at 6:20 am, the last at 11 pm. */
const BLUE_PERIODS = [6 * 60 + 20, 7 * 60, 8 * 60, 11 * 60, 17 * 60, 20 * 60, 22 * 60, 23 * 60]

/** When the Red Line's trains between APMC and Koteshwar Road leave after 10 pm: every 20 minutes up to the last one. */
export const LATE_RED: Record<string, string[]> = {
  apmc: ["22:10", "22:30", "22:50", "23:10"],
  koteshwar_road: ["22:00", "22:20", "22:40", "23:00"],
}
/** The copied trains are a minute early, so the 10 pm train is in there as 21:59. */
const COPIED_LATE = "21:59"

const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

/** When Blue Line trains leave each end on this kind of day, in minutes from midnight. */
export function blueLineStarts(dayType: string): number[] {
  const starts = BLUE_PERIODS.slice(1).flatMap((end, index) => {
    const start = BLUE_PERIODS[index]
    const range = blueLineEvery(dayType, start).split(" to ").map(Number) // "5 to 6": 5 and 6 in turn
    const every = (range[0] + range[range.length - 1]) / 2
    const trains = Math.round((end - start) / every)
    return Array.from({ length: trains }, (_, train) => start + Math.round((train * (end - start)) / trains))
  })
  return [...starts, BLUE_PERIODS[BLUE_PERIODS.length - 1]]
}

/** Copies of one train that leave at other times. The stops and the minutes between them stay. */
const copies = (pattern: TrainSchedule, startTimes: string[], dayType = pattern.dayType) =>
  startTimes.map((startTime) => ({ ...pattern, id: `${pattern.stations[0]}-${dayType}-${startTime}`, dayType, startTime }))

const isShortRed = ({ stations }: TrainSchedule) => stations[0] in LATE_RED && stations[stations.length - 1] in LATE_RED

export function withGmrcTrains(trains: TrainSchedule[]): TrainSchedule[] {
  const kept = trains.filter((train) => train.line !== "blue" && !(isShortRed(train) && train.startTime >= COPIED_LATE))
  const lateRed = Object.entries(LATE_RED).flatMap(([from, startTimes]) => {
    const pattern = kept.find((train) => isShortRed(train) && train.stations[0] === from)
    return pattern ? copies(pattern, startTimes) : []
  })
  const blue = (["forward", "backward"] as const).flatMap((direction) => {
    const pattern = trains.find((train) => train.line === "blue" && train.direction === direction)
    return pattern ? DAY_TYPES.flatMap((dayType) => copies(pattern, blueLineStarts(dayType).map(toTime), dayType)) : []
  })
  return [...kept, ...lateRed, ...blue]
}

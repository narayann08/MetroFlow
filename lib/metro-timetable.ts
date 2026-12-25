/**
 * metro-timetable.ts: every train of a day from one station in one direction, hour by hour, like
 * the timetable that hangs on a platform.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { blueLineEvery } from "./metro-frequency"
import type { DayKind } from "./guide"
import { isAboutTrain, minuteAt } from "./metro-trip"
import { schedulesByStation } from "./metro/timetable"

export interface TimetableHour {
  /** "08:00", for the trains from 8:00 to 8:59. */
  hour: string
  trains: {
    /** "08:05" */
    time: string
    /** The id of the station where this train ends. */
    end: string
    /** GMRC prints no time for it, ours is worked out. */
    isAbout: boolean
  }[]
  /** Minutes between Blue Line trains, two of them where that changes within the hour. Empty on other lines. */
  every: string[]
}

export interface DayTimetable {
  hours: TimetableHour[]
  /** The ids of the stations where these trains end, the one of most trains first. */
  ends: string[]
}

const two = (number: number) => String(number).padStart(2, "0")

/** The trains from a station to the very next one, `nextId`, on this kind of day. */
export function dayTimetable(stationId: string, nextId: string, kind: DayKind): DayTimetable {
  const trains = (schedulesByStation.get(stationId) ?? [])
    .filter((train) => (!train.dayType || train.dayType === kind) && train.stations[train.stations.indexOf(stationId) + 1] === nextId)
    .sort((a, b) => minuteAt(a, stationId) - minuteAt(b, stationId))

  const hours: TimetableHour[] = []
  const perEnd = new Map<string, number>()
  for (const train of trains) {
    const minute = minuteAt(train, stationId)
    const hour = `${two(Math.floor(minute / 60))}:00`
    if (hours.at(-1)?.hour !== hour) hours.push({ hour, trains: [], every: [] })
    const row = hours.at(-1)!
    const end = train.stations.at(-1)!
    row.trains.push({ time: `${hour.slice(0, 3)}${two(minute % 60)}`, end, isAbout: isAboutTrain(train.id) })
    perEnd.set(end, (perEnd.get(end) ?? 0) + 1)
    if (train.line === "blue") {
      // the hour in which a train starts decides how long after it the next one comes, at every stop
      const every = blueLineEvery(kind, minuteAt(train, train.stations[0]))
      if (!row.every.includes(every)) row.every.push(every)
    }
  }
  return { hours, ends: [...perEnd].sort(([, a], [, b]) => b - a).map(([end]) => end) }
}

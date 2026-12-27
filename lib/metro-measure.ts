/**
 * metro-measure.ts: how late a train really is, measured by a phone that rides in it.
 *
 * GMRC publishes no positions. But a phone in a train knows where it is, and the timetable says at
 * which minute the train should have been there. The time since then is how late the train is.
 * All of it is worked out in the browser, so the position goes nowhere.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import type { LineId } from "./metro-lines"
import { endedRun, trainRun, waitingRun } from "./metro-run"
import { besideTrack } from "./metro-trains"
import { INTERCHANGE_STATIONS, INTERCHANGE_STOP, NORMAL_STOP } from "./metro/segmentTimings"
import { getDayType } from "./metro/routePlanner"
import { getISTTimeComponents } from "./metro/time"
import { trainSchedules, type TrainSchedule } from "./metro/timetable"
import { todayIst } from "./dates"

/** How far a phone in a train can seem to be from the track. */
const NEAR_KM = 0.2
/** Two pieces of track are as good as equally near: at a station the phone is beside both. */
const SAME_KM = 0.03
/** This close to the first or the last stop, as a share of the way to the next one, the phone is at that stop. */
const AT_END = 0.05
/** In minutes. A train that seems to be further off than this is another train. */
const MOST_EARLY = 5
const MOST_LATE = 20

interface Place {
  lat: number
  lon: number
}

/** How late a train is, and since when we know. */
export interface Late {
  trainId: string
  /** Less than 0 when it is early. */
  seconds: number
  /** When it was measured, "18:12". */
  seen: string
  /** Measured by this phone, not by the one of whoever sent the link. */
  isOwn: boolean
}

/** Trains belong to the day on which they left, and the last ones can be late until after midnight. */
const HOURS_AFTER = 1
const dayOfTrains = (moment: Date) => todayIst(new Date(moment.getTime() - HOURS_AFTER * 3_600_000))

function minuteOfDay(moment: Date): number {
  const { hours, minutes, seconds } = getISTTimeComponents(moment)
  return (hours < HOURS_AFTER ? hours + 24 : hours) * 60 + minutes + seconds / 60
}

const startOf = (train: TrainSchedule) => Number(train.startTime.slice(0, 2)) * 60 + Number(train.startTime.slice(3))
const stopMinutes = (stationId: string) => (INTERCHANGE_STATIONS.includes(stationId) ? INTERCHANGE_STOP : NORMAL_STOP) / 60

function lateIn(train: TrainSchedule, here: Place, moment: Date): number | null {
  const now = minuteOfDay(moment)
  const pieces = train.stations.slice(1).map((to, index) => {
    const from = train.stations[index]
    const { offKm, share } = besideTrack(from, to, [here.lat, here.lon])
    const leaves = startOf(train) + train.stationTimes[index] + (index === 0 ? 0 : stopMinutes(from))
    const arrives = startOf(train) + train.stationTimes[index + 1]
    // before it leaves its first station a train isn't early, it waits
    if (index === 0 && share < AT_END) return { offKm, late: Math.max(now - leaves, 0) }
    const isThere = index === train.stations.length - 2 && share > 1 - AT_END
    return { offKm, late: now - (isThere ? arrives : leaves + (arrives - leaves) * share) }
  })
  const nearest = Math.min(...pieces.map(({ offKm }) => offKm))
  if (nearest > NEAR_KM) return null
  const possible = pieces.filter(({ offKm, late }) => offKm <= nearest + SAME_KM && late >= -MOST_EARLY && late <= MOST_LATE).map(({ late }) => late)
  if (possible.length === 0) return null
  return Math.round(60 * possible.reduce((best, late) => (Math.abs(late) < Math.abs(best) ? late : best)))
}

/** How many seconds behind the timetable this train is when the phone is in it. Null when it can't be in it. */
export function secondsLate(trainId: string, here: Place, moment: Date): number | null {
  const train = trainSchedules.find(({ id }) => id === trainId)
  return train ? lateIn(train, here, moment) : null
}

/** One measurement: how late the train seemed to be, and when. */
export interface Measurement {
  seconds: number
  moment: Date
}

/**
 * True when the phone rides the other way than the train. In a train that stands still the lateness
 * grows as fast as the clock. When the two go apart it grows twice as fast.
 */
export function goesOtherWay(first: Measurement, last: Measurement): boolean {
  const passed = (last.moment.getTime() - first.moment.getTime()) / 1000
  return last.seconds - first.seconds > 1.5 * passed + 90
}

function isAtLastStop({ stations }: TrainSchedule, here: Place): boolean {
  const { offKm, share } = besideTrack(stations.at(-2)!, stations.at(-1)!, [here.lat, here.lon])
  return offKm <= NEAR_KM && share > 1 - AT_END
}

export interface TrainHere {
  id: string
  line: LineId
  towards: string
  /** 0 at its last stop: a train stands there for a while, so nobody can tell whether it came late. */
  seconds: number
  isAtEnd: boolean
}

/** The trains in which this phone can be: the likeliest one to each end of the line, those closest to the timetable first. */
export function trainsHere(here: Place, moment: Date): TrainHere[] {
  const dayType = getDayType(new Date(`${dayOfTrains(moment)}T12:00:00Z`))
  const perEnd = new Map<string, TrainHere & { off: number }>()
  for (const train of trainSchedules) {
    if (train.dayType && train.dayType !== dayType) continue
    const late = lateIn(train, here, moment)
    if (late === null) continue
    const isThere = isAtLastStop(train, here)
    // who sits in a train at its last stop came with the one that is in, not with the next one long before its time
    const off = isThere && late < 0 ? 60 * MOST_LATE - late : Math.abs(late)
    const end = train.stations[train.stations.length - 1]
    if ((perEnd.get(end)?.off ?? Infinity) <= off) continue
    const isAtEnd = isThere && late >= 0
    const seconds = isAtEnd ? 0 : late
    const run = trainRun(train.id, moment, seconds) ?? waitingRun(train.id, moment) ?? (isAtEnd ? endedRun(train.id, moment) : null)
    if (run) perEnd.set(end, { id: train.id, line: run.train.line, towards: run.stops[run.stops.length - 1].station.name, seconds, isAtEnd, off })
  }
  return [...perEnd.values()].sort((a, b) => a.off - b.off).map(({ id, line, towards, seconds, isAtEnd }) => ({ id, line, towards, seconds, isAtEnd }))
}

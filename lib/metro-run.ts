/**
 * metro-run.ts: one train on the map, from its first stop to its last, with the time at each.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { timeIst } from "./dates"
import { minutesUntil, toTime } from "./format"
import { asIfOnTime, trainsAt, type MetroTrain } from "./metro-trains"
import { minuteAt } from "./metro-trip"
import { stations, type Station } from "./metro/metroData"
import { trainSchedules } from "./metro/timetable"

export interface TrainRun {
  /** Where the train is now, as on the map. */
  train: MetroTrain
  /** Every stop from the first to the last, with its time, "HH:MM". */
  stops: { station: Station; time: string }[]
  /** The stop it stands at, or the one it gets to next. */
  at: number
}

/** For so long after its last stop someone may still ask about a train. */
const ENDED_MINUTES = 20
/** From here on a train that hasn't left yet stands at its first station. */
const WAITS_MINUTES = 5

/** Where it is on its way, counted in stops: 2.5 is halfway from the third stop to the fourth. */
export const placeInRun = ({ train, at }: TrainRun) => (train.isStopped ? at : at - 1 + train.between.share)

/**
 * The train with this id at this moment. Null when it isn't running (any more). When its lateness was
 * measured (metro-measure.ts), its place and its times go by that.
 */
export function trainRun(trainId: string, moment: Date, secondsLate = 0): TrainRun | null {
  const train = trainsAt(asIfOnTime(moment, secondsLate)).find(({ id }) => id === trainId)
  const schedule = trainSchedules.find(({ id }) => id === trainId)
  if (!train || !schedule) return null
  const stops = schedule.stations.map((id) => ({ station: stations[id], time: toTime(minuteAt(schedule, id) + Math.round(secondsLate / 60)) }))
  return { train, stops, at: stops.findIndex(({ station }) => station.name === train.nextStop) }
}

/** The same in the last minutes before it leaves, as it stands at its first station: it isn't on the map yet, but people get on. */
export function waitingRun(trainId: string, moment: Date): TrainRun | null {
  const schedule = trainSchedules.find(({ id }) => id === trainId)
  if (!schedule) return null
  const wait = minutesUntil(schedule.startTime, timeIst(moment))
  if (wait <= 0 || wait > WAITS_MINUTES) return null
  const thisMinute = Math.floor(moment.getTime() / 60_000)
  const leaving = trainRun(trainId, new Date((thisMinute + wait) * 60_000))
  return leaving && { ...leaving, train: { ...leaving.train, isStopped: true }, at: 0 }
}

/** The same in the first minutes after its last stop, as it stood there: the timetable takes it off the map soon, but people still sit in it. */
export function endedRun(trainId: string, moment: Date): TrainRun | null {
  const schedule = trainSchedules.find(({ id }) => id === trainId)
  if (!schedule) return null
  const since = minutesUntil(timeIst(moment), toTime(minuteAt(schedule, schedule.stations.at(-1)!)))
  if (since < 0 || since > ENDED_MINUTES) return null
  const thisMinute = Math.floor(moment.getTime() / 60_000)
  return trainRun(trainId, new Date((thisMinute - since) * 60_000))
}

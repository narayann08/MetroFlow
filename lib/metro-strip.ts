/**
 * metro-strip.ts: a line drawn straight, like the strip above the doors of a metro car, and where
 * the trains are on it. A place is a share of the strip: 0 is its left end, 1 its right end.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { timeIst } from "./dates"
import type { LineId } from "./metro-lines"
import { placeInRun, trainRun } from "./metro-run"
import type { MetroTrain } from "./metro-trains"
import { stopsOfTrain, timeOfTrain } from "./metro-trip"
import { stations, type Station } from "./metro/metroData"
import { lineStations } from "./metro/segmentTimings"

export interface StripTrain {
  id: string
  place: number
  /** It goes to the right on the strip. */
  isForward: boolean
  endLine: LineId
}

/** The trains on a whole line, from its first station at the left to its last at the right. */
export function trainsOnStrip(line: LineId, trains: MetroTrain[]): StripTrain[] {
  const ids = lineStations[line]
  return trains
    .filter((train) => train.line === line)
    .map(({ id, between, endLine }) => {
      const [from, to] = [ids.indexOf(between.from), ids.indexOf(between.to)]
      return { id, place: (from + (to - from) * between.share) / (ids.length - 1), isForward: to > from, endLine }
    })
}

/** A train on its way to one station: the stops up to there, the last of them the station itself. */
export interface Approach {
  stops: Station[]
  place: number
  endLine: LineId
  /** How many stops it still makes, this one included. 0 when it stands here. */
  away: number
}

const FEWEST_STOPS = 5 // a strip of one or two stops doesn't look like a line

/** Null when the train isn't running, starts at this station, or has left it. In the minute when it leaves it still counts as here. */
export function approachTo(stationId: string, trainId: string, moment: Date): Approach | null {
  const run = trainRun(trainId, moment)
  if (!run) return null
  const here = run.stops.findIndex(({ station }) => station.id === stationId)
  if (here < 1 || (placeInRun(run) > here && run.stops[here].time < timeIst(moment))) return null
  const place = Math.min(placeInRun(run), here)
  const first = Math.max(0, Math.min(Math.floor(place), here - FEWEST_STOPS + 1))
  return {
    stops: run.stops.slice(first, here + 1).map(({ station }) => station),
    place: (place - first) / (here - first),
    endLine: run.train.endLine,
    away: Math.ceil(here - place),
  }
}

/** The same way before the train has left its first station: its last stops up to here, and where and when it starts. Null once it has left, and at that first station itself. */
export function beforeStart(stationId: string, trainId: string, moment: Date): { stops: Station[]; from: Station; time: string } | null {
  const ids = stopsOfTrain(trainId)
  const here = ids.indexOf(stationId)
  if (here < 1) return null
  const time = timeOfTrain(trainId, ids[0])
  if (time <= timeIst(moment)) return null
  return { stops: ids.slice(Math.max(0, here - FEWEST_STOPS + 1), here + 1).map((id) => stations[id]), from: stations[ids[0]], time }
}

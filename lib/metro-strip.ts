/**
 * metro-strip.ts: a line drawn straight, like the strip above the doors of a metro car, and where
 * the trains are on it. A place is a share of the strip: 0 is its left end, 1 its right end.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import type { LineId } from "./metro-lines"
import { placeInRun, trainRun } from "./metro-run"
import type { MetroTrain } from "./metro-trains"
import type { Station } from "./metro/metroData"
import { lineStations } from "./metro/segmentTimings"

export interface StripTrain {
  id: string
  place: number
  /** It goes to the right on the strip. */
  isForward: boolean
}

/** The trains on a whole line, from its first station at the left to its last at the right. */
export function trainsOnStrip(line: LineId, trains: MetroTrain[]): StripTrain[] {
  const ids = lineStations[line]
  return trains
    .filter((train) => train.line === line)
    .map(({ id, between }) => {
      const [from, to] = [ids.indexOf(between.from), ids.indexOf(between.to)]
      return { id, place: (from + (to - from) * between.share) / (ids.length - 1), isForward: to > from }
    })
}

/** A train on its way to one station: the stops up to there, the last of them the station itself. */
export interface Approach {
  stops: Station[]
  place: number
  /** How many stops it still makes, this one included. 0 when it stands here. */
  away: number
}

const FEWEST_STOPS = 5 // a strip of one or two stops doesn't look like a line

/** Null when the train isn't running, starts at this station, or has left it. */
export function approachTo(stationId: string, trainId: string, moment: Date): Approach | null {
  const run = trainRun(trainId, moment)
  if (!run) return null
  const here = run.stops.findIndex(({ station }) => station.id === stationId)
  const place = placeInRun(run)
  if (here < 1 || place > here) return null
  const first = Math.max(0, Math.min(Math.floor(place), here - FEWEST_STOPS + 1))
  return {
    stops: run.stops.slice(first, here + 1).map(({ station }) => station),
    place: (place - first) / (here - first),
    away: Math.ceil(here - place),
  }
}

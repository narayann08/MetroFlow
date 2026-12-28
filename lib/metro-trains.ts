/**
 * metro-trains.ts: where every metro train is right now, and the track it runs on.
 *
 * GMRC publishes no live positions, so this is the timetable: which two stations a train is
 * between comes from the copied lib/metro/trainPositions.ts, and this file puts it on the
 * track. It is worked out again every second, so everything about the track is ready beforehand.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { stations } from "./metro/metroData"
import shapes from "./metro/routeSegments.generated.json"
import { lineStations } from "./metro/segmentTimings"
import { getCurrentTrainPositions, type TrainPosition } from "./metro/trainPositions"
import { LINE_IDS, lineOfEnd, type LineId } from "./metro-lines"

/** lat, lon */
export type TrackPoint = [number, number]

export interface MetroTrain {
  id: string
  /** The line of the track it is on now: a train to Gandhinagar starts out on the Red Line. */
  line: LineId
  towards: string
  /** The line of its last station. Its second car has this colour, so it shows how far the train goes. */
  endLine: LineId
  lat: number
  lon: number
  /** Degrees clockwise from north, in the direction of travel. */
  bearing: number
  isStopped: boolean
  /** The station it stands at when it is stopped. */
  nextStop: string
  /** The two stations it is between, by their ids, and how much of the way it has gone: 0 to 1. */
  between: { from: string; to: string; share: number }
}

/** The track from one station to the next, in the direction of travel. */
interface Track {
  line: LineId
  points: TrackPoint[]
  /** How far along the track each point is. */
  km: number[]
}

const KM_PER_DEGREE = 111.2
const EAST_SHARE = Math.cos((23.1 * Math.PI) / 180) // a degree east is this much shorter than one north, at Ahmedabad
/** The bearing is taken over the track this far behind and ahead, so small kinks don't turn the train. */
const LOOK_KM = 0.03

function kmBetween(a: TrackPoint, b: TrackPoint): { east: number; north: number } {
  return { east: (b[1] - a[1]) * KM_PER_DEGREE * EAST_SHARE, north: (b[0] - a[0]) * KM_PER_DEGREE }
}

function shapeBetween(from: string, to: string): TrackPoint[] {
  const shape = (shapes as unknown as Record<string, { geometry: TrackPoint[] }>)[`${from}-${to}`].geometry
  // The shape to PDEU starts 190 m past the platform at GNLU, where the other shapes meet.
  return from === "gnlu" && to === "pdpu" ? [stations.gnlu.coordinates, ...shape] : shape
}

function makeTrack(line: LineId, points: TrackPoint[]): Track {
  const km = [0]
  for (let i = 1; i < points.length; i++) {
    const step = kmBetween(points[i - 1], points[i])
    km.push(km[i - 1] + Math.hypot(step.east, step.north))
  }
  return { line, points, km }
}

/** Both directions of every piece of track, as "from-to". */
const tracks = new Map<string, Track>()
for (const line of LINE_IDS) {
  const ids = lineStations[line]
  for (let i = 1; i < ids.length; i++) {
    const points = shapeBetween(ids[i - 1], ids[i])
    tracks.set(`${ids[i - 1]}-${ids[i]}`, makeTrack(line, points))
    tracks.set(`${ids[i]}-${ids[i - 1]}`, makeTrack(line, [...points].reverse()))
  }
}

/** The point this far along the track, or its nearest end. */
function pointAt({ points, km }: Track, distance: number): TrackPoint {
  const next = km.findIndex((passed) => passed > distance)
  if (next === -1) return points[points.length - 1]
  if (next === 0) return points[0]
  const share = (distance - km[next - 1]) / (km[next] - km[next - 1])
  const [lat, lon] = points[next - 1]
  return [lat + (points[next][0] - lat) * share, lon + (points[next][1] - lon) * share]
}

/** Where a place is beside the track from one station to the next: how far off it, and how much of the way it has gone, 0 to 1. */
export function besideTrack(from: string, to: string, place: TrackPoint): { offKm: number; share: number } {
  const { points, km } = tracks.get(`${from}-${to}`)!
  let best = { offKm: Infinity, share: 0 }
  for (let i = 1; i < points.length; i++) {
    const way = kmBetween(points[i - 1], points[i])
    const off = kmBetween(points[i - 1], place)
    const length = Math.hypot(way.east, way.north)
    // the point of this straight piece that is nearest to the place
    const part = length === 0 ? 0 : Math.max(0, Math.min((off.east * way.east + off.north * way.north) / length ** 2, 1))
    const offKm = Math.hypot(off.east - way.east * part, off.north - way.north * part)
    if (offKm < best.offKm) best = { offKm, share: (km[i - 1] + part * length) / km[km.length - 1] }
  }
  return best
}

function bearingAt(track: Track, distance: number): number {
  const { east, north } = kmBetween(pointAt(track, distance - LOOK_KM), pointAt(track, distance + LOOK_KM))
  return ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360
}

function toTrain(position: TrainPosition): MetroTrain[] {
  const track = tracks.get(`${position.fromStationId}-${position.toStationId}`)
  if (!track) return []
  const distance = track.km[track.km.length - 1] * position.progress
  const [lat, lon] = pointAt(track, distance)
  const isStopped = position.status === "stopped"
  // a train at the end of its trip stands at the far station; every other stopped train hasn't left the near one
  const isAtNearStation = isStopped && position.progress === 0
  return [
    {
      id: position.id,
      line: track.line,
      towards: position.destination,
      endLine: lineOfEnd(position.destinationId),
      lat,
      lon,
      bearing: bearingAt(track, distance),
      isStopped,
      nextStop: stations[isAtNearStation ? position.fromStationId : position.toStationId].name,
      between: { from: position.fromStationId, to: position.toStationId, share: position.progress },
    },
  ]
}

/** The moment for which the timetable has a train where it is now: a late train is where it should have been that long ago. */
export const asIfOnTime = (moment: Date, secondsLate: number) => new Date(moment.getTime() - secondsLate * 1000)

/** Where every train should be at this moment, by the timetable. One whose lateness was measured is where it really is. */
export function trainsAt(moment: Date, late: { trainId: string; seconds: number } | null = null): MetroTrain[] {
  const trains = getCurrentTrainPositions(moment)
  if (!late) return trains.flatMap(toTrain)
  const measured = getCurrentTrainPositions(asIfOnTime(moment, late.seconds)).filter(({ id }) => id === late.trainId)
  return [...trains.filter(({ id }) => id !== late.trainId), ...measured].flatMap(toTrain)
}

/** A whole line's track, end to end. */
export function linePath(line: LineId): TrackPoint[] {
  return trackThrough(lineStations[line])
}

/** The track through these stations in order. A straight line where two of them are not neighbours. */
export function trackThrough(stationIds: string[]): TrackPoint[] {
  const path: TrackPoint[] = []
  for (let i = 1; i < stationIds.length; i++) {
    const [from, to] = [stationIds[i - 1], stationIds[i]]
    const points = tracks.get(`${from}-${to}`)?.points ?? [stations[from].coordinates, stations[to].coordinates]
    // each piece starts where the last one ended: that point goes in once
    path.push(...(path.length > 0 ? points.slice(1) : points))
  }
  return path
}

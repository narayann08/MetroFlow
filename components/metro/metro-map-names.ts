/**
 * metro-map-names.ts: which station names fit on the metro map, and where each one goes.
 *
 * A name goes beside, above, below or at a corner of its station, whichever covers the least
 * of the lines and of the room their trains run in, or a little further away when that is free. A
 * main name may cover a line but no other name, and the rest neither of the two nor stand in the
 * way of trains, so zooming in fills the map up without piles of names.
 */

import L from "leaflet"
import type { Room } from "@/components/metro/metro-map-view"
import type { Station } from "@/lib/metro/metroData"
import type { TrackPoint } from "@/lib/metro-trains"

/** A station, or the visitor's own position. */
export type Named = Pick<Station, "id" | "name" | "coordinates">

/** From the middle of the station: how far away the name is, and which way it grows from there. */
export interface NamePlace {
  x: number
  y: number
  growX: -1 | 0 | 1
  growY: -1 | 0 | 1
  /** What it covers, in the map's own pixels at this zoom. */
  box: L.Bounds
}

/** The first of two equally good places wins: beside the station is easiest to read. */
const PLACES: [NamePlace["growX"], NamePlace["growY"]][] = [
  [1, 0],
  [-1, 0],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [-1, 1],
]
/** How much further from its station a name may stand, in pixels, to get out of the way of the trains. */
const FURTHER = [0, 6, 12, 18, 24]
const FURTHER_COST = 0.6 // for each of these pixels: near its station a name is easiest to read
const CORNER_COST = 6 // and at its height: on a slanted line, a name at a corner looks like the next station's
const TRAINS_COST = 1 // for each pixel of track whose trains would run over the name
const END_COST = 30 // at the end of a line, where trains stand and wait
const LETTER_WIDTH = 6.6 // on average, a little on the wide side
const NAME_HEIGHT = 16
const LABEL_PADDING = L.point(8, 2) // around the letters of a name with a background, as in globals.css
const NAME_ROOM = 6 // at each side of a name: two in one row with less between them read as one
const DOT = 6 // half a station
const DOT_COST = 20 // covering a station is as bad as covering this many pixels of a line
const OUTSIDE_COST = 900 // a name cut off by the edge of the map is worse than one on a line
const WRONG_COST = 100 // a name nearer to another station is read as that one's
const NAME_COST = 1000 // nothing is worse than a name on a name, on the buttons or on the credit

/** What a name may do and still be shown. */
interface Rule {
  /** At most this much of the costs above, for what it covers. */
  covers: number
  /** At most this many pixels of track whose trains would run over it. */
  trains: number
  /** Another station may be this near to it, as a share of the way to its own. */
  ofOwn: number
}
const ALWAYS: Rule = { covers: Infinity, trains: Infinity, ofOwn: 0 }
const MAIN: Rule = { covers: NAME_COST - 1, trains: Infinity, ofOwn: 0.5 }
const IF_ROOM: Rule = { covers: 6, trains: 24, ofOwn: 1 }

/** How far a point is from a box, 0 inside it. */
const away = ({ x, y }: L.Point, { min, max }: L.Bounds) => Math.hypot(Math.max(min!.x - x, 0, x - max!.x), Math.max(min!.y - y, 0, y - max!.y))

/** A straight piece of track. */
type Piece = [L.Point, L.Point]

/** How many pixels of track run through this box. */
function covered(box: L.Bounds, track: Piece[]): number {
  let length = 0
  for (const [from, to] of track) {
    const inside = L.LineUtil.clipSegment(from, to, box)
    if (inside) length += inside[0].distanceTo(inside[1])
  }
  return length
}

export function placeNames({
  map,
  zoom,
  always,
  main,
  ifRoom,
  gap,
  isLabel,
  around,
  paths,
  tracks,
  ends,
  trainRoom,
  room,
  alwaysRoom,
}: {
  map: L.Map
  zoom: number
  /** Named whatever they cover, in order of importance. */
  always: Named[]
  /** Named unless that covers another name, in order of importance. */
  main: Named[]
  /** Named where there is room. */
  ifRoom: Named[]
  /** Pixels from the middle of a station to its name. */
  gap: (station: Named) => number
  /** True for a name with a background. */
  isLabel: (station: Named) => boolean
  /** Every dot on the map: names keep clear of them. */
  around: Named[]
  /** The lines that names keep clear of. */
  paths: TrackPoint[][]
  /** Wherever trains run. */
  tracks: TrackPoint[][]
  /** Where the lines end. */
  ends: TrackPoint[]
  /** How many pixels a train reaches out from the middle of its track. */
  trainRoom: number
  /** What the map shows when nobody has moved it. */
  room: Room
  /** The same for the names that are always there, when the map shows less for them. */
  alwaysRoom: Room | null
}): Map<string, NamePlace> {
  // the map's own pixels at this zoom, wherever it is panned to: names never jump while it moves
  const toPixels = (at: TrackPoint) => map.project(at, zoom)
  const piecesOf = (path: TrackPoint[]): Piece[] => {
    const points = path.map(toPixels)
    return points.slice(1).map((to, index) => [points[index], to])
  }
  const [lines, rails] = [paths, tracks].map((some) => some.flatMap(piecesOf))
  const dots = around.map((station) => ({ id: station.id, at: toPixels(station.coordinates) }))
  const endPoints = ends.map(toPixels)
  const taken: L.Bounds[] = []
  const places = new Map<string, NamePlace>()

  const place = (station: Named, rule: Rule, { inside, covered: corners } = room) => {
    if (places.has(station.id)) return
    const at = toPixels(station.coordinates)
    const hasLabel = isLabel(station)
    const padding = hasLabel ? LABEL_PADDING : L.point(0, 0)
    const width = station.name.length * LETTER_WIDTH + 4 + 2 * padding.x
    const height = NAME_HEIGHT + 2 * padding.y
    const reach = gap(station) + FURTHER[FURTHER.length - 1] + trainRoom
    const surroundings = L.bounds(at.subtract([width + reach, height + reach]), at.add([width + reach, height + reach]))
    const nearDots = dots.filter((dot) => dot.id !== station.id && surroundings.contains(dot.at))
    const [nearLines, nearRails] = [lines, rails].map((some) => some.filter(([from, to]) => L.LineUtil.clipSegment(from, to, surroundings)))
    let best: { place: NamePlace; covers: number; trains: number; cost: number } | null = null
    for (const further of FURTHER) {
      if (best && best.cost <= further * FURTHER_COST) break // nothing further away can be better
      const far = gap(station) + further
      for (const [growX, growY] of PLACES) {
        const isCorner = growX !== 0 && growY !== 0
        const near = isCorner ? far * 0.6 : far // a corner is further away than a side
        const x = growX * near
        const y = growY * near
        const corner = at.add([x + ((growX - 1) / 2) * width, y + ((growY - 1) / 2) * height])
        const box = L.bounds(corner.subtract([NAME_ROOM, 0]), corner.add([width + NAME_ROOM, height]))
        const withTrains = L.bounds(corner.subtract([trainRoom, trainRoom]), corner.add([width + trainRoom, height + trainRoom]))
        const onNames = [...taken, ...corners].filter((other) => other.overlaps(box)).length
        const onDots = nearDots.filter((dot) => box.overlaps(L.bounds(dot.at.subtract([DOT, DOT]), dot.at.add([DOT, DOT])))).length
        const [own, other] = [away(at, box), Math.min(...nearDots.map((dot) => away(dot.at, box)))]
        // the chosen station has a ring and a label, which nobody takes for the one beside it
        const isWrong = !hasLabel && other < own
        const isMisleading = other < own * rule.ofOwn
        const covers = (onNames + (isMisleading ? 1 : 0)) * NAME_COST + onDots * DOT_COST + (inside.contains(box) ? 0 : OUTSIDE_COST) + covered(box, nearLines)
        const trains = covered(withTrains, nearRails)
        const atEnds = endPoints.filter((end) => withTrains.contains(end)).length * END_COST
        const cost = covers + (isWrong ? WRONG_COST : 0) + trains * TRAINS_COST + atEnds + further * FURTHER_COST + (isCorner ? CORNER_COST : 0)
        if (!best || cost < best.cost) best = { place: { x, y, growX, growY, box }, covers, trains, cost }
      }
    }
    if (!best || best.covers > rule.covers || best.trains > rule.trains) return
    places.set(station.id, best.place)
    taken.push(best.place.box)
  }

  always.forEach((station) => place(station, ALWAYS, alwaysRoom ?? room))
  main.forEach((station) => place(station, MAIN))
  ifRoom.forEach((station) => place(station, IF_ROOM))
  return places
}

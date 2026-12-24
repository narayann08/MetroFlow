/**
 * metro-map-names.ts: which station names fit on the metro map, and where each one goes.
 *
 * A name goes beside, above, below or at a corner of its station, whichever covers the least
 * of the lines. A main name may cover a line but no other name, and the rest neither of the two,
 * so zooming in fills the map up without piles of names.
 */

import L from "leaflet"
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
const LETTER_WIDTH = 6.6 // on average, a little on the wide side
const NAME_HEIGHT = 16
const NAME_ROOM = 2 // around a name
const DOT = 6 // half a station
const DOT_COST = 20 // covering a station is as bad as covering this many pixels of a line
const OUTSIDE_COST = 500 // a name cut off by the edge of the map is worse than one on a line
const NAME_COST = 1000 // nothing is worse than a name on a name
const LINE_ALLOWED = 6 // a name may touch this many pixels of a line before it is left out

/** How many pixels of the lines run through this box. */
function covered(box: L.Bounds, lines: L.Point[][]): number {
  let length = 0
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const inside = L.LineUtil.clipSegment(line[i - 1], line[i], box)
      if (inside) length += inside[0].distanceTo(inside[1])
    }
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
  padding,
  around,
  paths,
  within,
  edgeRoom,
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
  /** Pixels around the letters, for a name with a background. */
  padding: (station: Named) => number
  /** Every dot on the map: names keep clear of them. */
  around: Named[]
  paths: TrackPoint[][]
  /** What the map frames, and how many pixels it shows around that. */
  within: L.LatLngBounds
  edgeRoom: number
}): Map<string, NamePlace> {
  // the map's own pixels at this zoom, wherever it is panned to: names never jump while it moves
  const toPixels = (at: TrackPoint) => map.project(at, zoom)
  const lines = paths.map((path) => path.map(toPixels))
  const dots = around.map((station) => ({ id: station.id, at: toPixels(station.coordinates) }))
  const frame = L.bounds(map.project(within.getNorthWest(), zoom).subtract([edgeRoom, edgeRoom]), map.project(within.getSouthEast(), zoom).add([edgeRoom, edgeRoom]))
  const taken: L.Bounds[] = []
  const places = new Map<string, NamePlace>()

  /** A name that costs more than `limit` is left out. */
  const place = (station: Named, limit: number) => {
    if (places.has(station.id)) return
    const at = toPixels(station.coordinates)
    const width = station.name.length * LETTER_WIDTH + 4 + 2 * padding(station)
    const far = gap(station)
    let best: { place: NamePlace; cost: number } | null = null
    for (const [growX, growY] of PLACES) {
      const near = growX !== 0 && growY !== 0 ? far * 0.6 : far // a corner is further away than a side
      const x = growX * near
      const y = growY * near
      const corner = at.add([x + ((growX - 1) / 2) * width, y + ((growY - 1) / 2) * NAME_HEIGHT])
      const box = L.bounds(corner.subtract([NAME_ROOM, 0]), corner.add([width + NAME_ROOM, NAME_HEIGHT]))
      const onNames = taken.filter((other) => other.overlaps(box)).length
      const onDots = dots.filter((dot) => dot.id !== station.id && box.overlaps(L.bounds(dot.at.subtract([DOT, DOT]), dot.at.add([DOT, DOT])))).length
      const cost = onNames * NAME_COST + onDots * DOT_COST + (frame.contains(box) ? 0 : OUTSIDE_COST) + covered(box, lines)
      if (!best || cost < best.cost) best = { place: { x, y, growX, growY, box }, cost }
      if (cost === 0) break
    }
    if (!best || best.cost > limit) return
    places.set(station.id, best.place)
    taken.push(best.place.box)
  }

  always.forEach((station) => place(station, Infinity))
  main.forEach((station) => place(station, NAME_COST - 1))
  ifRoom.forEach((station) => place(station, LINE_ALLOWED))
  return places
}

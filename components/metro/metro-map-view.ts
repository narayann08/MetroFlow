/**
 * metro-map-view.ts: how much of the metro map can be seen, and what lies on it. On an upright
 * phone the panel slides up over its lower part.
 */

import L from "leaflet"

export const NUMBER_ROOM = 56 // the number of trains lies across the top
const CREDIT_ROOM = 46 // and the map's credit along the bottom
const STILL_MS = 120

/** What lies in the corners of the map, width and height with some room around it: + and -, the number of trains, and the map's credit. */
export const BUTTONS: L.PointTuple = [60, 104]
const NUMBER: L.PointTuple = [264, 52]
const CREDIT: L.PointTuple = [160, 24]
const PANEL_OVER = 16 // the panel's round corners lie over this much of the map
const NAME_EDGE = 6 // a name ends this far from the side of the map
const FREE = 200

const panelOf = () => document.querySelector("[data-panel]")?.getBoundingClientRect()

/** The panel lies under the map in the page, and over it once the page has scrolled. */
const isStacked = (map: L.Map) => {
  const panel = panelOf()
  return !!panel && panel.right > map.getContainer().getBoundingClientRect().left
}

/** How many pixels at the lower edge of the map are under the panel. */
export function coveredBelow(map: L.Map): number {
  const panel = panelOf()
  return panel && isStacked(map) ? Math.max(0, Math.min(map.getSize().y, map.getContainer().getBoundingClientRect().bottom - panel.top)) : 0
}

/** The part of the map where something can be seen. `side` is the room left at both sides. */
export function openPart(map: L.Map, side: number, below = CREDIT_ROOM): L.Bounds {
  const { x, y } = map.getSize()
  const covered = coveredBelow(map)
  const open = y - covered
  const top = Math.min(NUMBER_ROOM, open * 0.4)
  return L.bounds([side, top], [x - side, Math.min(y - below, covered > 0 ? open - Math.min(28, open * 0.2) : y)])
}

/** The room that is left around what the map shows. */
export interface Padding {
  paddingTopLeft: L.PointTuple
  paddingBottomRight: L.PointTuple
}

/** Around a searched place and its station: enough for their names. */
export const PLACE_ROOM = 72
export const PLACE_FRAME: Padding = { paddingTopLeft: [PLACE_ROOM, NUMBER_ROOM], paddingBottomRight: [PLACE_ROOM, PLACE_ROOM] }

/** Where names can go, and the corners where something lies already, in the map's own pixels at one zoom. */
export interface Room {
  inside: L.Bounds
  covered: L.Bounds[]
}

/** The room for names when the map shows these bounds and nobody has moved it. */
export function roomFor(map: L.Map, zoom: number, shown: L.LatLngBounds, { paddingTopLeft, paddingBottomRight }: Padding): Room {
  const box = L.bounds(map.project(shown.getNorthWest(), zoom), map.project(shown.getSouthEast(), zoom))
  const [topLeft, bottomRight] = [box.getTopLeft(), box.getBottomRight()]
  // Leaflet puts the bounds in the middle of what the padding leaves
  const shift = L.point(paddingBottomRight).subtract(paddingTopLeft).divideBy(2)
  const min = box.getCenter().add(shift).subtract(map.getSize().divideBy(2))
  const max = min.add(map.getSize()).subtract([0, isStacked(map) ? PANEL_OVER : 0])
  // closer up the map can be moved, so there is room on every side
  if (!L.bounds(min, max).contains(box)) return { inside: L.bounds(topLeft.subtract([FREE, FREE]), bottomRight.add([FREE, FREE])), covered: [] }
  return {
    inside: L.bounds(min.add([NAME_EDGE, NAME_EDGE]), max.subtract([NAME_EDGE, NAME_EDGE])),
    covered: [
      L.bounds(min, min.add(BUTTONS)),
      L.bounds([max.x - NUMBER[0], min.y], [max.x, min.y + NUMBER[1]]),
      L.bounds(max.subtract(CREDIT), max),
    ],
  }
}

/** At once beside the panel. Under it, as soon as the page has stopped scrolling: only then it is known what is covered. */
export function whenStill(map: L.Map, then: () => void): () => void {
  if (!isStacked(map)) {
    then()
    return () => {}
  }
  let before = NaN
  const timer = window.setInterval(() => {
    const isStill = window.scrollY === before
    before = window.scrollY
    if (!isStill) return
    window.clearInterval(timer)
    then()
  }, STILL_MS)
  return () => window.clearInterval(timer)
}

"use client"

/**
 * metro-map-trains.tsx: the trains on the metro map. Every second each one is put where the
 * timetable has it, or where a phone in it says it is, and CSS slides it there, so nothing is redrawn in between. React never
 * hears about a step: the markers are moved directly.
 *
 * Trains let the pointer through, so a train standing at a station never blocks it. Which
 * train the pointer is on is worked out from its position instead (metro-map-pointer.ts). They are hidden from
 * screen readers: the page says the same in words.
 */

import L from "leaflet"
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react"
import { useMap } from "react-leaflet"
import type { ComingTrain } from "@/components/metro/metro-map"
import { sizeAt, TRAIN } from "@/components/metro/metro-map-sizes"
import { coveredBelow, openPart } from "@/components/metro/metro-map-view"
import { useOnScreen } from "@/hooks/use-on-screen"
import { useText } from "@/hooks/use-text"
import { timeIst } from "@/lib/dates"
import { minutesUntil } from "@/lib/format"
import { LINES, type LineId } from "@/lib/metro-lines"
import { trainRun } from "@/lib/metro-run"
import { trainsAt, type MetroTrain, type TrackPoint } from "@/lib/metro-trains"
import { isAboutTrain } from "@/lib/metro-trip"
import type { Text } from "@/lib/words"

const PANE = "metro-trains"
const STEP_MS = 1000 // the same as the slide in globals.css
const CALM_STEP_MS = 10_000 // for people who asked their device for less motion: a jump now and then
const COMING_SCALE = 1.2 // as in globals.css
const TAG_GAP = 4 // between a train and its minutes
const LOW_ROOM = 72 // for "Reset view" below the chosen train, and the number of trains above it
const FOLLOW_MS = 500
const EDGE = 24 // a chosen train closer to the edge of the map than this is brought back in
const BUTTON_ROOM = 100 // "Reset view", in the lower corner
const ON_TRACK_KM = 0.08
const KM_PER_DEGREE = 111.2
const EAST_SHARE = 0.92 // a degree east is this much shorter than one north, at Ahmedabad

export interface TrainMarker {
  marker: L.Marker
  train: MetroTrain
  /** Its turn in degrees. It may pass 360, so the train never spins the long way round. */
  turn: number
}

/** A stretch of the trip's track on one line. */
export interface TripPart {
  line: LineId
  track: TrackPoint[]
}

/** What the page has chosen: it changes how a train looks, not where it is. */
interface Chosen {
  tripParts: TripPart[]
  trainId: string | null
  /** Measured by a phone in the chosen train. */
  late: { trainId: string; seconds: number } | null
  coming: ComingTrain[]
  text: Text
}

/** Trains on the trip's own track stay strong, the others fade. */
function isOnTrip(train: MetroTrain, parts: TripPart[]): boolean {
  const toKm = ([lat, lon]: TrackPoint) => L.point(lon * EAST_SHARE * KM_PER_DEGREE, lat * KM_PER_DEGREE)
  const at = toKm([train.lat, train.lon])
  return parts.some(
    ({ line, track }) =>
      line === train.line && track.some((to, i) => i > 0 && L.LineUtil.pointToSegmentDistance(at, toKm(track[i - 1]), toKm(to)) < ON_TRACK_KM),
  )
}

/** "Red Line towards APMC" and "Paldi in 1 min". */
export function describeTrain({ id, line, towards, isStopped, nextStop }: MetroTrain, text: Text, secondsLate = 0): [string, string] {
  const name = text.ride(text.lines[line], text.ends(towards))
  const stop = text.ends(nextStop)
  if (isStopped) return [name, text.at(stop)]
  const moment = new Date()
  const run = trainRun(id, moment, secondsLate)
  const minutes = run ? minutesUntil(run.stops[run.at].time, timeIst(moment)) : 0
  return [name, `${stop} ${minutes > 0 ? text.inMinutes(minutes, isAboutTrain(id)) : text.underAMinute}`]
}

/** From the point on the track to the middle of the train beside it, in pixels. */
function besideTrack(turn: number, side: number): L.Point {
  const heading = (turn * Math.PI) / 180
  return L.point(-Math.cos(heading) * side, -Math.sin(heading) * side)
}

/** The middle of a train on the screen, and half its width and height there. */
export function trainOnMap(map: L.Map, { train, turn }: TrainMarker): { middle: L.Point; halfWidth: number; halfHeight: number } {
  const { length, width, side } = TRAIN[sizeAt(map.getZoom())]
  const [east, north] = [Math.abs(Math.sin((turn * Math.PI) / 180)), Math.abs(Math.cos((turn * Math.PI) / 180))]
  return {
    middle: map.latLngToContainerPoint([train.lat, train.lon]).add(besideTrack(turn, side)),
    halfWidth: (east * length + north * width) / 2,
    halfHeight: (north * length + east * width) / 2,
  }
}

/** How far a label must move sideways to stay inside the map. */
export const shiftInside = (map: L.Map, x: number, width: number) =>
  Math.max(width / 2 + 6, Math.min(x, map.getSize().x - width / 2 - 6)) - x

function setText(node: Element | null, text: string) {
  if (node && node.textContent !== text) node.textContent = text
}

/** The ring and the label of the chosen train, the minutes on the ones that are coming, and the fading on a trip. */
function dress(map: L.Map, entry: TrainMarker, { tripParts, trainId, late, coming, text }: Chosen) {
  const element = entry.marker.getElement()
  if (!element) return
  const { train, turn } = entry
  const isChosen = train.id === trainId
  const arrival = coming.find((next) => next.trainId === train.id)
  element.dataset.chosen = String(isChosen)
  element.dataset.coming = String(!!arrival)
  element.dataset.faded = String(tripParts.length > 0 && !isChosen && !arrival && !isOnTrip(train, tripParts))

  const minutes = arrival ? minutesUntil(arrival.time, timeIst()) : 0
  const [tag, label] = [element.querySelector("b"), element.querySelector("span")]
  const isAbout = isAboutTrain(train.id)
  const wait = minutes > 0 ? `${isAbout ? `${text.about} ` : ""}${text.minutes(minutes)}` : text.now(isAbout)
  setText(tag, arrival ? wait : "")
  const [name, next] = isChosen ? describeTrain(train, text, late?.seconds) : ["", ""]
  setText(label && label.firstElementChild, name)
  setText(label && label.lastElementChild, next)
  if (!label || (!isChosen && !arrival)) return

  const { middle, halfHeight } = trainOnMap(map, entry)
  const beside = besideTrack(turn, TRAIN[sizeAt(map.getZoom())].side)
  element.style.setProperty("--x", `${beside.x}px`)
  element.style.setProperty("--y", `${beside.y}px`)
  element.style.setProperty("--half", `${halfHeight}px`)
  if (!isChosen) return
  // the label goes below, as on hover, and above when the panel, a button or the map's end is there
  const isLow = middle.y + halfHeight + label.offsetHeight + LOW_ROOM > map.getSize().y - coveredBelow(map)
  element.dataset.low = String(isLow && middle.y - halfHeight - label.offsetHeight > LOW_ROOM)
  element.style.setProperty("--shift", `${shiftInside(map, middle.x, label.offsetWidth)}px`)
}

/** A box on the screen as pixels of the map. */
function boxOnMap(map: L.Map, element: Element): L.Bounds {
  const [box, frame] = [element.getBoundingClientRect(), map.getContainer().getBoundingClientRect()]
  return L.bounds([box.left - frame.left, box.top - frame.top], [box.right - frame.left, box.bottom - frame.top])
}

/**
 * The minutes on the coming trains, soonest first: above, below, beside or at a corner of the
 * train, where they cover neither each other nor a coming train nor a name. Without room they are left out: the
 * panel has them all.
 */
function placeTags(map: L.Map, trains: Map<string, TrainMarker>, coming: ComingTrain[]) {
  if (coming.length === 0) return
  const frame = L.bounds([4, 4], map.getSize().subtract([4, 4]))
  const boxesOf = (selector: string) => [...map.getContainer().querySelectorAll(selector)].map((element) => boxOnMap(map, element))
  const taken = [
    ...boxesOf('.mf-metro-stop b[data-shown="true"], .mf-metro-stop [data-selected="true"], .mf-here b, .mf-train[data-chosen="true"] span, .leaflet-control'),
    ...coming.flatMap(({ trainId }) => {
      const entry = trains.get(trainId)
      if (!entry) return []
      const { middle, halfWidth, halfHeight } = trainOnMap(map, entry)
      const half = L.point(halfWidth, halfHeight).multiplyBy(COMING_SCALE)
      return L.bounds(middle.subtract(half), middle.add(half))
    }),
  ]

  for (const { trainId } of [...coming].sort((a, b) => a.time.localeCompare(b.time))) {
    const entry = trains.get(trainId)
    const tag = entry?.marker.getElement()?.querySelector("b")
    if (!entry || !tag) continue
    const { middle, halfWidth, halfHeight } = trainOnMap(map, entry)
    const half = L.point(tag.offsetWidth / 2, tag.offsetHeight / 2)
    const x = halfWidth * COMING_SCALE + TAG_GAP + half.x
    const y = halfHeight * COMING_SCALE + TAG_GAP + half.y
    const sides = [L.point(0, -y), L.point(0, y), L.point(x, 0), L.point(-x, 0)]
    const places = [...sides, L.point(x, -y), L.point(x, y), L.point(-x, -y), L.point(-x, y)]
    // where it was a second ago comes first, so it doesn't hop about
    const before = Number(tag.dataset.place ?? 0)
    const boxAt = (index: number) => L.bounds(middle.add(places[index]).subtract(half), middle.add(places[index]).add(half))
    const isFree = (index: number) => frame.contains(boxAt(index)) && !taken.some((other) => other.overlaps(boxAt(index)))
    const place = [before, ...places.keys()].find(isFree)
    tag.dataset.hidden = String(place === undefined)
    if (place === undefined) continue
    tag.dataset.place = String(place)
    tag.style.setProperty("--tag-x", `${places[place].x}px`)
    tag.style.setProperty("--tag-y", `${places[place].y}px`)
    taken.push(boxAt(place))
  }
}

const watchTab = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange)
  return () => document.removeEventListener("visibilitychange", onChange)
}

export function MetroTrains({
  trainsRef,
  tripParts,
  trainId,
  late,
  coming,
  onCount,
}: Omit<Chosen, "text"> & {
  trainsRef: RefObject<Map<string, TrainMarker>>
  /** Told how many trains run, whenever that changes. */
  onCount: (count: number) => void
}) {
  const map = useMap()
  const text = useText()
  const container = useRef<HTMLElement | null>(map.getContainer())
  const isOnScreen = useOnScreen(container)
  const isTabOpen = useSyncExternalStore(watchTab, () => !document.hidden)
  const isRunning = isOnScreen && isTabOpen
  const isZooming = useRef(false)
  const chosen = useRef<Chosen>({ tripParts, trainId, late, coming, text })

  // above the stations, below the labels
  useEffect(() => {
    const trains = trainsRef.current
    const pane = map.getPane(PANE) ?? map.createPane(PANE)
    pane.setAttribute("aria-hidden", "true")
    return () => {
      trains.forEach(({ marker }) => marker.remove())
      trains.clear()
    }
  }, [map, trainsRef])

  // on its own, because a zoom may end while the trains are paused
  useEffect(() => {
    const onZoomStart = () => {
      isZooming.current = true
      map.getPane(PANE)?.removeAttribute("data-sliding")
    }
    const onZoomEnd = () => {
      isZooming.current = false
    }
    map.on({ zoomstart: onZoomStart, zoomend: onZoomEnd })
    return () => {
      map.off({ zoomstart: onZoomStart, zoomend: onZoomEnd })
    }
  }, [map])

  // a new choice shows at once, without a stop in the slide
  useEffect(() => {
    chosen.current = { tripParts, trainId, late, coming, text }
    trainsRef.current.forEach((entry) => dress(map, entry, chosen.current))
    placeTags(map, trainsRef.current, coming)
  }, [map, trainsRef, tripParts, trainId, late, coming, text])

  useEffect(() => {
    const pane = map.getPane(PANE)
    if (!isRunning || !pane) return
    const trains = trainsRef.current
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const step = (isSliding: boolean) => {
      if (isZooming.current) return // Leaflet is moving the markers itself
      pane.toggleAttribute("data-sliding", isSliding)
      const now = new Set<string>()
      for (const train of trainsAt(new Date(), chosen.current.late)) {
        now.add(train.id)
        let entry = trains.get(train.id)
        if (!entry) {
          const icon = L.divIcon({ className: "mf-train", iconSize: [0, 0], html: "<i></i><b></b><span><em></em><em></em></span>" })
          const marker = L.marker([train.lat, train.lon], { icon, pane: PANE, interactive: false, keyboard: false }).addTo(map)
          entry = { marker, train, turn: train.bearing }
          trains.set(train.id, entry)
        }
        entry.train = train
        entry.turn += ((((train.bearing - entry.turn) % 360) + 540) % 360) - 180
        entry.marker.setLatLng([train.lat, train.lon])
        const element = entry.marker.getElement()
        if (!element) continue
        // Leaflet rounds a marker to whole pixels. A train moves less than that in a second, and would wobble.
        L.DomUtil.setPosition(element, map.project([train.lat, train.lon]).subtract(map.getPixelOrigin()))
        element.style.setProperty("--c", LINES[train.line].color)
        element.style.setProperty("--to", LINES[train.endLine].color)
        element.style.setProperty("--turn", `${entry.turn}deg`)
        dress(map, entry, chosen.current)
      }
      for (const [id, { marker }] of trains) {
        if (now.has(id)) continue
        marker.remove()
        trains.delete(id)
      }
      placeTags(map, trains, chosen.current.coming)
      onCount(now.size) // the same number again changes nothing in React
    }

    step(false) // after a pause they jump to where they are now
    const timer = window.setInterval(() => step(!isCalm), isCalm ? CALM_STEP_MS : STEP_MS)
    const onZoomEnd = () => step(false)
    map.on("zoomend", onZoomEnd)
    return () => {
      window.clearInterval(timer)
      map.off("zoomend", onZoomEnd)
    }
  }, [map, trainsRef, isRunning, onCount])

  return null
}

/** Brings the chosen train back when it leaves the view, until the visitor moves the map. The + and - buttons don't count: then it stays in the middle. */
export function FollowTrain({
  trainsRef,
  trainId,
  hasButton,
}: {
  trainsRef: RefObject<Map<string, TrainMarker>>
  trainId: string | null
  /** "Reset view" is there. */
  hasButton: boolean
}) {
  const map = useMap()
  const below = useRef<number | undefined>(undefined)
  useEffect(() => {
    below.current = hasButton ? BUTTON_ROOM : undefined
  }, [hasButton])

  useEffect(() => {
    if (trainId === null) return
    const container = map.getContainer()
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // never at once: the map may still be on its way to what the page shows now
    const timer = window.setInterval(() => {
      const train = trainsRef.current.get(trainId)?.train
      if (!train) return
      const room = openPart(map, EDGE, below.current)
      const at = map.latLngToContainerPoint([train.lat, train.lon])
      if (!room.contains(at)) map.panBy(at.subtract(room.getCenter()), { animate: !isCalm, duration: 0.6 })
    }, FOLLOW_MS)

    const stop = () => window.clearInterval(timer)
    const onTouch = (event: TouchEvent) => event.touches.length > 1 && stop()
    const onKey = (event: KeyboardEvent) => event.key.startsWith("Arrow") && stop()
    const onWheel = () => map.scrollWheelZoom.enabled() && stop()
    map.on("dragstart", stop)
    container.addEventListener("touchstart", onTouch, { passive: true })
    container.addEventListener("wheel", onWheel, { passive: true })
    container.addEventListener("keydown", onKey)
    return () => {
      stop()
      map.off("dragstart", stop)
      container.removeEventListener("touchstart", onTouch)
      container.removeEventListener("wheel", onWheel)
      container.removeEventListener("keydown", onKey)
    }
  }, [map, trainsRef, trainId])

  return null
}

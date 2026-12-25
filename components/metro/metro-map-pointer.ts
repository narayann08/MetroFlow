/**
 * metro-map-pointer.ts: what a click, a tap or the pointer on the metro map is meant for.
 *
 * The buttons of stations close together lie over each other, and trains run over them, so the
 * thing on top is often not the one that was meant. The one whose middle is nearest is.
 */

import L from "leaflet"
import { sizeAt, TRAIN } from "@/components/metro/metro-map-sizes"
import { trainOnMap, type TrainMarker } from "@/components/metro/metro-map-trains"
import { stations } from "@/lib/metro/metroData"

const STATIONS = Object.values(stations)
const ON_DOT = 6 // this close to the middle of a station it is always the station
const STATION_REACH = 22 // a tap this many pixels from a station still means it
const MOUSE_REACH = 14 // the same for a train
const FINGER_REACH = 22
const NAME_DISTANCE = 8 // on a station's name counts as this near to the station

export type Meant = { kind: "train" | "station"; id: string } | null

interface Place {
  clientX: number
  clientY: number
  timeStamp: number
}

const JUST_NOW_MS = 1000
const fingers = new WeakMap<HTMLElement, Place>()

/** A phone puts a tap on the button it thinks was meant, not where the finger was. This remembers the finger. */
export function watchFinger(container: HTMLElement): () => void {
  const onTouchEnd = ({ changedTouches: [{ clientX, clientY }], timeStamp }: TouchEvent) => fingers.set(container, { clientX, clientY, timeStamp })
  container.addEventListener("touchend", onTouchEnd, { passive: true })
  return () => container.removeEventListener("touchend", onTouchEnd)
}

interface Near {
  id: string | null
  distance: number
}

function nearestStation(map: L.Map, point: L.Point, target: Element | null): Near {
  let near: Near = { id: null, distance: STATION_REACH }
  for (const { id, coordinates } of STATIONS) {
    const distance = map.latLngToContainerPoint(coordinates).distanceTo(point)
    if (distance <= near.distance) near = { id, distance }
  }
  const named = target?.closest(".mf-metro-stop b")?.closest<HTMLElement>(".mf-metro-stop")?.dataset.station
  return named && near.distance > NAME_DISTANCE ? { id: named, distance: NAME_DISTANCE } : near
}

function nearestTrain(map: L.Map, trains: Map<string, TrainMarker>, point: L.Point): Near {
  const reach = window.matchMedia("(pointer: coarse)").matches ? FINGER_REACH : MOUSE_REACH
  let near: Near = { id: null, distance: Math.max(reach, TRAIN[sizeAt(map.getZoom())].length / 2) }
  for (const entry of trains.values()) {
    const distance = trainOnMap(map, entry).middle.distanceTo(point)
    if (distance <= near.distance) near = { id: entry.train.id, distance }
  }
  return near
}

/** A place on the screen, and what is on top there. */
interface Spot {
  target: Element | null
  clientX: number
  clientY: number
}

/** The place of a click or the pointer. */
function whereMeant(map: L.Map, event: MouseEvent): Spot {
  const finger = fingers.get(map.getContainer())
  if (finger && Math.abs(event.timeStamp - finger.timeStamp) < JUST_NOW_MS) {
    const { clientX, clientY } = finger
    return { target: document.elementFromPoint(clientX, clientY), clientX, clientY }
  }
  return { target: event.target instanceof Element ? event.target : null, clientX: event.clientX, clientY: event.clientY }
}

/** Null where there is nothing. */
export function meantBy(map: L.Map, trains: Map<string, TrainMarker>, event: MouseEvent): Meant {
  const spot = whereMeant(map, event)
  if (event.type === "click" && event.detail === 0) {
    // a click by a screen reader is on the button itself, without a place
    const id = spot.target?.closest<HTMLElement>(".mf-metro-stop")?.dataset.station
    return id ? { kind: "station", id } : null
  }
  return meantAt(map, trains, spot)
}

/** The same for a place on the screen, where a finger is for example. */
export function meantAt(map: L.Map, trains: Map<string, TrainMarker>, { target, clientX, clientY }: Spot): Meant {
  const point = L.DomEvent.getMousePosition({ clientX, clientY } as MouseEvent, map.getContainer())
  const station = nearestStation(map, point, target)
  if (station.id && station.distance <= ON_DOT) return { kind: "station", id: station.id }

  const train = nearestTrain(map, trains, point)
  if (train.id && train.distance < station.distance) return { kind: "train", id: train.id }
  return station.id ? { kind: "station", id: station.id } : null
}

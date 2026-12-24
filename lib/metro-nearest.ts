/**
 * metro-nearest.ts: the metro station nearest to the visitor, however far away it is.
 *
 * A visitor can be anywhere, so it counts the earth as round. It runs in the browser: the
 * position goes nowhere.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { stations, type Station } from "./metro/metroData"

export interface NearStation {
  station: Station
  /** In a straight line, not a walk. */
  metres: number
}

const EARTH_RADIUS_M = 6_371_000
const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Metres in a straight line between two places (the haversine formula). */
function metresBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const half = (from: number, to: number) => Math.sin(radians(to - from) / 2) ** 2
  const share = half(lat1, lat2) + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * half(lon1, lon2)
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(share))
}

export const metresTo = (station: Station, lat: number, lon: number) => metresBetween(lat, lon, ...station.coordinates)

export function nearestOfAll(lat: number, lon: number): NearStation {
  return Object.values(stations)
    .map((station) => ({ station, metres: metresTo(station, lat, lon) }))
    .reduce((nearest, next) => (next.metres < nearest.metres ? next : nearest))
}

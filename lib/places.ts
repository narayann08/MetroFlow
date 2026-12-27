/**
 * places.ts: hospitals, colleges, malls and other places in Ahmedabad and Gandhinagar, and the
 * metro station nearest to each. The list (places.generated.json) is made by scripts/make-places.mjs.
 * Most of it comes from OpenStreetMap. It is large, so the page loads it last.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { nearestOfAll, type NearStation } from "./metro-nearest"
import { matchingStations, namesOf } from "./metro-search"
import type { Station } from "./metro/metroData"
import rows from "./places.generated.json"
import { isInside, withoutSpaces, wordsOf, wordStarts } from "./search"
import { closest } from "./spelling"

export type PlaceKind = "health" | "food" | "shopping" | "sights" | "study" | "worship" | "homes" | "travel" | "work" | "area"

export interface Place {
  /** "place-12", so that it is never taken for a station. */
  id: string
  name: string
  kind: PlaceKind
  lat: number
  lon: number
  /** Other words for it. Only the well-known places have them. */
  words: string | null
}

export const PLACES: Place[] = (rows as [string, PlaceKind, number, number, string?][]).map(([name, kind, lat, lon, words = null], index) => ({
  ...{ id: `place-${index}`, name, kind, lat, lon, words },
}))

const byId = new Map(PLACES.map((place) => [place.id, place]))
export const placeById = (id: string): Place | null => byId.get(id) ?? null

/** Over this many metres from every station, a place is not near the metro. */
export const NEAR_METRES = 2_000

const nearest = new Map<string, NearStation>()
/** The station nearest to a place, in a straight line. */
export function stationNear(place: Place): NearStation {
  const known = nearest.get(place.id)
  if (known) return known
  const found = nearestOfAll(place.lat, place.lon)
  nearest.set(place.id, found)
  return found
}

const STARTS = PLACES.map((place) => ({ place, starts: wordStarts(place.name), words: place.words ? wordStarts(place.words) : [] }))
type Entry = (typeof STARTS)[number]

/** From the best match to the weakest. Several places can have the same name: "Civil Hospital" is first of all the big one, and "Vastrapur" the part of the city, not the small railway station. */
const MATCHES: ((entry: Entry, typed: string) => boolean)[] = [
  ({ starts, place }, typed) => place.words !== null && starts[0] === typed,
  ({ starts, place }, typed) => (place.kind === "area" || place.kind === "homes") && starts[0] === typed,
  ({ starts, place }, typed) => place.words !== null && starts[0].startsWith(typed),
  ({ starts }, typed) => starts[0] === typed,
  ({ starts, words }, typed) => words.length > 0 && (isInside(starts, typed) || isInside(words, typed)),
  ({ starts }, typed) => starts[0].startsWith(typed),
  ({ starts }, typed) => starts.some((start) => start.startsWith(typed)),
  ({ starts }, typed) => isInside(starts, typed),
]

/** The places that match what is typed, best first. Fewer than 3 letters match too much. */
export function searchPlaces(query: string, most: number): Place[] {
  const typed = withoutSpaces(query)
  if (typed.length < 3) return []
  const words = wordsOf(query)
  const rankOf = (entry: Entry) => {
    const rank = MATCHES.findIndex((matches) => matches(entry, typed))
    if (rank !== -1) return rank
    // the words in any order: "hospital civil"
    const hasAll = (starts: string[]) => words.length > 1 && words.every((word) => isInside(starts, word))
    return hasAll(entry.starts) ? MATCHES.length : hasAll([...entry.starts, ...entry.words]) ? MATCHES.length + 1 : -1
  }
  return STARTS.map((entry) => ({ place: entry.place, rank: rankOf(entry) }))
    .filter(({ rank }) => rank !== -1)
    .sort((a, b) => a.rank - b.rank) // the well-known ones come first in the list, and stay first among equals
    .slice(0, most)
    .map(({ place }) => place)
}

/**
 * In wrong letters: the name of a place counts for less than that of a station ("gurukool" is Gurukul Road), and
 * the name of something near a station for less than the place itself.
 */
const PLACE_BEHIND = 1.3
const NEAR_BEHIND = 3

/** For when nothing matches as typed: the stations and places with the closest spelling. */
export function closestOf(query: string, most: number): (Station | Place)[] {
  const behind = (item: Station | Place, name: string) => ("kind" in item ? (name === item.name ? PLACE_BEHIND : 0) : item.aliases?.includes(name) ? NEAR_BEHIND : 0)
  return closest(query, [...matchingStations(""), ...PLACES], (item) => ("kind" in item ? [item.name, item.words ?? ""] : namesOf(item)), behind).slice(0, most)
}

export interface NearPlace extends NearStation {
  place: Place
}

/** Well-known places of one kind that are near the metro, the nearest first. */
export function placesOfKind(kind: PlaceKind): NearPlace[] {
  return PLACES.filter((place) => place.words !== null && place.kind === kind)
    .map((place) => ({ place, ...stationNear(place) }))
    .filter(({ metres }) => metres <= NEAR_METRES)
    .sort((a, b) => a.metres - b.metres)
}

/** Well-known places for which this station is the nearest one. Parts of the city are left out: they are around it, not near it. */
export function placesNear(stationId: string, most: number): NearPlace[] {
  return PLACES.filter((place) => place.words !== null && place.kind !== "area")
    .map((place) => ({ place, ...stationNear(place) }))
    .filter(({ station, metres }) => station.id === stationId && metres <= NEAR_METRES)
    .sort((a, b) => a.metres - b.metres)
    .slice(0, most)
}

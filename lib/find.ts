/**
 * find.ts: what a search field offers for what is typed: metro stations by their names, and places by
 * theirs, the best first.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { matchedPlace, matchingStations, searchStations } from "./metro-search"
import type { Station } from "./metro/metroData"
import type { Place } from "./places"
import { withoutSpaces, wordsOf, wordStarts } from "./search"
import { translated, withInitials } from "./spelling"

const MOST_PLACES = 12
const MOST_LIKELY = 8 // of what is only spelled like it
const FEW = 3 // with fewer places than this, something else may have been meant

export const isPlace = (item: Station | Place): item is Place => "kind" in item

/** What to look for: as typed, or in English when no station has it in its name. "આઈઆઈએમ" is IIM. */
export const lookFor = (typed: string) => (matchingStations(typed).length > 0 ? typed : translated(withInitials(typed)))

const ROAD = /\b(road|highway)$/i

/**
 * "Ashram Road" and "Acher" are other names of stations. A place of such a name comes before the station,
 * because it is known where it stands. But not what is only on that road, or has the letters in the middle
 * of a word: "Teachers".
 */
function calledExactly(query: string, found: Station[], [best]: Place[]): Station[] {
  const typed = withoutSpaces(query)
  const starts = best ? [...wordStarts(best.name), ...wordStarts(best.words ?? "")] : []
  const isPlaceMeant = ROAD.test(query.trim()) ? best && withoutSpaces(best.name) === typed : wordsOf(query).every((word) => starts.some((start) => start.startsWith(word)))
  return isPlaceMeant ? [] : found.filter(({ aliases = [] }) => aliases.some((alias) => withoutSpaces(alias) === typed))
}

/** The stations of that name, then places, then stations with something of that name near them, then what is only spelled like it. `places` is null until they have loaded. */
export function find(query: string, places: typeof import("./places") | null): (Station | Place)[] {
  const found = matchingStations(query)
  const named = found.filter((station) => matchedPlace(station, query) === undefined)
  const foundPlaces = places?.searchPlaces(query, MOST_PLACES) ?? []
  // The names of places are in English only, so what is typed in Gujarati or Hindi has to be compared by its sound.
  const isUnsure = found.length === 0 ? foundPlaces.length < FEW : foundPlaces.length === 0 && /[\u0900-\u0aff]/.test(query)
  const likely = !isUnsure ? [] : places ? places.closestOf(query, MOST_LIKELY) : searchStations(query)
  return [...new Set([...named, ...calledExactly(query, found, foundPlaces), ...foundPlaces, ...found, ...likely])]
}

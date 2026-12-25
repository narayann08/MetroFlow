/**
 * metro-search.ts: finds a metro station by its name in English, Gujarati or Hindi, or by a
 * landmark near it ("Palladium Mall"). Capitals, spaces and punctuation do not matter, and a
 * name typed a little wrong is found too.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { LINE_IDS } from "./metro-lines"
import { stations, type Station } from "./metro/metroData"
import { lineStations } from "./metro/segmentTimings"
import { isInside, simplify, withoutSpaces, wordsOf, wordStarts } from "./search"
import { closest } from "./spelling"

/** People add these to any station's name. */
const SAID_OF_ALL = ["metro", "station", "મેટ્રો", "સ્ટેશન", "मेट्रो", "स्टेशन"].map(simplify)

/** What is typed without them: "Sabarmati station" is "sabarmati". */
const nameIn = (query: string) => wordsOf(query).filter((word) => !SAID_OF_ALL.includes(word))

/** Every station once, line after line. One on two lines stands on the first of them. */
const IN_LINE_ORDER = [...new Set(LINE_IDS.flatMap((line) => lineStations[line]))].map((id) => {
  const station = stations[id]
  const names = [station.name, station.nameGu ?? "", station.nameHi ?? ""].map(wordStarts)
  const landmarks = (station.aliases ?? []).map(wordStarts)
  return { station, names, landmarks, all: [...names, ...landmarks] }
})

type Entry = (typeof IN_LINE_ORDER)[number]

/** From the best match to the weakest. "Thaltej" itself comes before "Thaltej Gam". */
const MATCHES: ((entry: Entry, typed: string) => boolean)[] = [
  ({ names }, typed) => names.some(([name]) => name === typed),
  ({ names }, typed) => names.some(([name]) => name.startsWith(typed)),
  ({ landmarks }, typed) => landmarks.some(([landmark]) => landmark === typed),
  ({ names }, typed) => names.some((name) => isInside(name, typed)),
  ({ landmarks }, typed) => landmarks.some(([landmark]) => landmark.startsWith(typed)),
  ({ landmarks }, typed) => landmarks.some((landmark) => isInside(landmark, typed)),
]

/** The stations that match as typed, best first. All of them, in line order, when no name is typed yet. */
export function matchingStations(query: string): Station[] {
  const typed = withoutSpaces(query)
  const words = nameIn(query)
  const name = words.join("")
  // as typed ("ADI Station"), then without "metro station" ("Sabarmati station"), then the words
  // in any order ("stadium Motera")
  const isMatch = [
    ...MATCHES.map((matches) => (entry: Entry) => typed !== "" && matches(entry, typed)),
    ...MATCHES.map((matches) => (entry: Entry) => name !== "" && matches(entry, name)),
    ({ all }: Entry) => name !== "" && words.every((word) => all.some((starts) => isInside(starts, word))),
  ]
  const found = IN_LINE_ORDER.map((entry) => ({ entry, rank: isMatch.findIndex((matches) => matches(entry)) }))
    .filter(({ rank }) => rank !== -1)
    .sort((a, b) => a.rank - b.rank) // keeps the line order among equals
  return (found.length === 0 && name === "" ? IN_LINE_ORDER : found.map(({ entry }) => entry)).map((entry) => entry.station)
}

/** Everything a station can be found by. */
export const namesOf = ({ name, nameGu = "", nameHi = "", aliases = [] }: Station) => [name, nameGu, nameHi, ...aliases]

/** The place near this station by which it was found: "Zydus Hospital" finds Thaltej. Undefined when its own name fits better. */
export function matchedPlace(station: Station, query: string): string | undefined {
  const typed = [withoutSpaces(query), nameIn(query).join("")].filter((words) => words !== "")
  const isIn = (name: string) => typed.some((words) => isInside(wordStarts(name), words))
  const { name, nameGu = "", nameHi = "", aliases = [] } = station
  if (typed.length === 0 || [name, nameGu, nameHi].some(isIn)) return undefined
  const best = aliases.find(isIn) ?? closest(query, namesOf(station), (own) => [own])[0]
  return aliases.find((alias) => alias === best)
}

/** The stations that match, or else those with the closest spelling. */
export function searchStations(query: string): Station[] {
  const found = matchingStations(query)
  return found.length > 0 ? found : closest(query, matchingStations(""), namesOf)
}

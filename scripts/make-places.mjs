/**
 * make-places.mjs: makes lib/places.generated.json, the places that the search knows, from two lists
 * in another folder: src/data/localPlaces.ts and src/data/popularPlaces.ts. Most of the places come
 * from OpenStreetMap (ODbL). The licence of the lists is in lib/metro/LICENSE.
 *
 * Run it again when those lists change: node --experimental-strip-types scripts/make-places.mjs <folder>
 */

import { writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

const folder = process.argv[2]
const load = (file) => import(pathToFileURL(`${folder}/src/data/${file}`).href)
const { localPlaces } = await load("localPlaces.ts")
const { popularPlaces } = await load("popularPlaces.ts")

/** Their many kinds, as the ten that the page names. A kind that isn't here is no place to go to by metro. */
const KINDS = {
  health: "hospital clinic doctors dentist blood_bank",
  food: "restaurant cafe fast_food food food_court bakery ice_cream",
  shopping: "mall supermarket marketplace market clothes",
  sights: "monument mosque museum attraction park garden lake cinema theatre bridge stadium science sports_centre library",
  study: "college university school education research",
  worship: "place_of_worship temple",
  homes: "apartments society residential bungalow hostel",
  travel: "transport station train_station bus_station",
  work: "office commercial building",
  area: "area suburb neighbourhood locality village place hotel club community_centre events_venue public_building police",
}
const kindOf = Object.fromEntries(Object.entries(KINDS).flatMap(([kind, theirs]) => theirs.split(" ").map((name) => [name, kind])))

const seen = new Set()
/** One row: name, kind, latitude, longitude, and for the well-known ones other words for it. */
function row({ n, t, c: [lat, lon], k }) {
  const name = n.replace(/\s+/g, " ").replace(/[.,\s]+$/, "")
  const key = `${name.toLowerCase()} ${lat.toFixed(2)} ${lon.toFixed(2)}` // the same place twice in one list
  if (!kindOf[t] || seen.has(key) || name.replace(/[^\p{L}]/gu, "").length < 4) return []
  seen.add(key)
  return [[name, name === "Gujarat High Court" ? "area" : kindOf[t], Number(lat.toFixed(4)), Number(lon.toFixed(4)), ...(k ? [k] : [])]]
}

const known = popularPlaces.flatMap(row)
const others = localPlaces.flatMap(row).sort((a, b) => a[0].localeCompare(b[0]))
writeFileSync(new URL("../lib/places.generated.json", import.meta.url), `[\n${[...known, ...others].map((place) => JSON.stringify(place)).join(",\n")}\n]\n`)
console.log(`${known.length} well-known places and ${others.length} others`)

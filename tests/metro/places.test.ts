/**
 * places.test.ts: finding a hospital, a college or a mall, and the station nearest to it.
 */

import { expect, test } from "vitest"
import { closestOf, NEAR_METRES, placeById, PLACES, placesNear, placesOfKind, searchPlaces, stationNear } from "../../lib/places"
import { withInitials } from "../../lib/spelling"
import { stations } from "../../lib/metro/metroData"

const first = (query: string) => searchPlaces(query, 5)[0]?.name

test("a place is found by its name, by other words for it, and in any order", () => {
  expect(first("civil hospital")).toMatch(/Civil Hospital/i)
  expect(first("hospital zydus")).toBe("Zydus Hospital")
  expect(first("airport")).toMatch(/Airport/)
  expect(first("kankaria")).toMatch(/Kankaria/)
})

test("one or two letters find nothing, and nor does nonsense", () => {
  expect(searchPlaces("", 5)).toEqual([])
  expect(searchPlaces("ci", 5)).toEqual([])
  expect(searchPlaces("qqqqqq", 5)).toEqual([])
})

test("a short word has to start a word of the name, a longer one may be inside one word", () => {
  expect(first("atira")).toMatch(/ATIRA/i) // not Sabarmati Railway
  expect(searchPlaces("atira", 20).some(({ name }) => name.startsWith("Sabarmati"))).toBe(false)
})

test("typed a little wrong, or in Gujarati or Hindi letters, a place is found by how it sounds", () => {
  const closest = (query: string) => closestOf(query, 5).map(({ name }) => name).join(", ")
  expect(closest("kankariya lek")).toMatch(/Kankaria/)
  expect(closest("ઝાયડસ હોસ્પિટલ")).toMatch(/Zydus Hospital/)
  expect(closest("साइंस सिटी")).toMatch(/Science City/)
  expect(closest("nirma university gate no 2")).toMatch(/Nirma University/)
  for (const nonsense of ["zzzz", "no such place", "asdfgh"]) expect(closestOf(nonsense, 5), nonsense).toEqual([])
})

test("letters by their Gujarati or Hindi names are the English ones", () => {
  expect(["આઈઆઈએમ", "आईआईएम", "आई आई एम", "સીજી રોડ", "એલડી", "જીએનએલયુ"].map(withInitials)).toEqual(["iim", "iim", "i i m", "cg રોડ", "ld", "gnlu"])
  expect(["પાલડી", "साबरमती", "iim", "સિવિલ હોસ્પિટલ"].map(withInitials)).toEqual(["પાલડી", "साबरमती", "iim", "સિવિલ હોસ્પિટલ"])
})

test("no more places than asked for, each of them once", () => {
  const found = searchPlaces("hospital", 12).map(({ id }) => id)
  expect(found).toHaveLength(12)
  expect(new Set(found).size).toBe(12)
  expect(placeById(found[0])?.id).toBe(found[0])
  expect(placeById("paldi")).toBeNull()
})

test("every place lies in or around the two cities, and has a name", () => {
  for (const { name, lat, lon } of PLACES) {
    expect(name.trim(), name).not.toBe("")
    expect(lat > 22.8 && lat < 23.4 && lon > 72.3 && lon < 72.9, `${name} ${lat} ${lon}`).toBe(true)
  }
})

test("the lists of the guide and of a station are near the metro, the nearest first", () => {
  const hospitals = placesOfKind("health")
  expect(hospitals.length).toBeGreaterThan(3)
  const metres = hospitals.map((near) => near.metres)
  expect(metres).toEqual([...metres].sort((a, b) => a - b))
  expect(metres.at(-1)).toBeLessThanOrEqual(NEAR_METRES)
  for (const id of Object.keys(stations)) {
    for (const { place, station } of placesNear(id, 6)) {
      expect(station.id).toBe(id)
      expect(stationNear(place).station.id).toBe(id)
    }
  }
})

/**
 * places.test.ts: finding a hospital, a college or a mall, and the station nearest to it.
 */

import { expect, test } from "vitest"
import { NEAR_METRES, placeById, PLACES, placesNear, placesOfKind, searchPlaces, stationNear } from "../../lib/places"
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

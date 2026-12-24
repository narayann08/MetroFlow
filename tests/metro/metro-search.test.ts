/**
 * metro-search.test.ts: finding a station the way people type it, and the page's links.
 */

import { expect, test } from "vitest"
import { metroPath, readMetroLink } from "../../lib/metro-link"
import { searchStations } from "../../lib/metro-search"

const names = (query: string) => searchStations(query).map((station) => station.name)

test("nothing typed gives all 54 stations once, in line order", () => {
  const all = searchStations("").map((station) => station.id)
  expect(all).toHaveLength(54)
  expect(new Set(all).size).toBe(54)
  expect([all[0], all[17], all[18], all.at(-1)]).toEqual(["thaltej_gam", "vastral_gam", "apmc", "gift_city"])
  expect(searchStations(" - ")).toHaveLength(54)
})

test("the best match comes first: the name itself, its start, its middle, then landmarks", () => {
  expect(names("thaltej")).toEqual(["Thaltej", "Thaltej Gam"])
  expect(names("sabarmati")).toEqual(["Sabarmati", "Sabarmati Railway Station", "Vadaj"]) // Sabarmati Ashram
  expect(names("sector 1").slice(0, 3)).toEqual(["Sector-1", "Sector-10A", "Sector 16"])
  expect(names("gam")).toEqual(["Thaltej Gam", "Vastral Gam", "Koba Gam"])
  expect(names("pdpu")).toEqual(["PDEU", "Raysan"]) // its old name, before "PDPU Road"
})

test("capitals, spaces and punctuation do not matter", () => {
  for (const typed of ["S P Stadium", "sp stadium", "SPSTADIUM", "s.p. stadium", " Sp-Stadium "]) {
    expect(names(typed)[0], typed).toBe("S P Stadium")
  }
})

test("landmarks, and Gujarati and Hindi names", () => {
  expect(names("Palladium Mall")).toEqual(["Thaltej"])
  expect(names("science city")).toEqual(["Thaltej Gam"])
  expect(names("Narendra Modi Stadium")).toEqual(["Motera Stadium"])
  expect(names("પાલડી")).toEqual(["Paldi"])
  expect(names("પાલડિ")).toEqual(["Paldi"]) // a short vowel for the long one
  expect(names("पालडी")).toEqual(["Paldi"])
})

test("words in another order, or with 'metro station' behind them", () => {
  expect(names("stadium motera")).toEqual(["Motera Stadium"])
  expect(names("Paldi metro station")).toEqual(["Paldi"])
  expect(names("kalupur station")).toEqual(["Kalupur"])
  expect(names("station")[0]).toBe("Sabarmati Railway Station")
  expect(names("metro station")).toHaveLength(54) // no name yet
})

test("'station' or 'metro' behind a name changes nothing, in any of the three languages", () => {
  expect(names("sabarmati station").slice(0, 2)).toEqual(["Sabarmati", "Sabarmati Railway Station"])
  for (const typed of ["thaltej metro", "Thaltej Metro Station", "થલતેજ મેટ્રો સ્ટેશન", "थलतेज मेट्रो"]) {
    expect(names(typed), typed).toEqual(["Thaltej", "Thaltej Gam"])
  }
  expect(names("ADI Station")[0]).toBe("Kalupur") // the railway's own code, so not without "station"
})

test("Gujarati and Hindi digits are digits", () => {
  expect(names("સેક્ટર ૧")[0]).toBe("Sector-1")
  expect(names("सेक्टर १")[0]).toBe("Sector-1")
})

test("a name typed a little wrong still finds its station", () => {
  expect(searchStations("paladi")[0].name).toBe("Paldi") // not Thaltej, for its Palladium Mall
  expect(names("thaltaj")).toEqual(["Thaltej", "Thaltej Gam"])
  expect(names("Sabermati")[0]).toBe("Sabarmati")
  expect(names("jivraj prk")[0]).toBe("Jivraj Park")
  expect(names("paladium mall")).toEqual(["Thaltej"])
})

test("one to three letters have to start a word", () => {
  expect(names("sg")).toEqual([]) // not Infocity, for "TCS Garima Park"
  expect(names("sbt")).toEqual(["Sabarmati Railway Station"])
})

test("a place without a metro station finds nothing", () => {
  expect(names("Junagadh")).toEqual([])
})

test("a link opens the station or the trip it names", () => {
  expect(readMetroLink("?station=paldi")).toEqual({ station: "paldi", from: null, to: null })
  expect(readMetroLink("?from=thaltej&to=paldi")).toEqual({ station: null, from: "thaltej", to: "paldi" })
  expect(readMetroLink("?to=paldi")).toEqual({ station: null, from: null, to: "paldi" })
  expect(readMetroLink("")).toEqual({ station: null, from: null, to: null })
})

test("a bad link chooses nothing", () => {
  expect(readMetroLink("?station=surat&from=toString&to=__proto__")).toEqual({ station: null, from: null, to: null })
  expect(readMetroLink("?from=paldi&to=paldi")).toEqual({ station: null, from: null, to: null })
  expect(readMetroLink("?from=nowhere&to=paldi")).toEqual({ station: null, from: null, to: "paldi" })
})

test("the path for a choice, which reads back as the same choice", () => {
  expect(metroPath({})).toBe("/")
  expect(metroPath({ station: null, from: null, to: null })).toBe("/")
  expect(metroPath({ station: "paldi" })).toBe("/?station=paldi")
  expect(metroPath({ from: "thaltej", to: "paldi" })).toBe("/?from=thaltej&to=paldi")
  for (const { id } of searchStations("")) expect(readMetroLink(metroPath({ station: id }).slice("/".length)).station).toBe(id)
})

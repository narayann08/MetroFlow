/**
 * find.test.ts: what a search field offers first, and to which metro station that leads.
 */

import { expect, test } from "vitest"
import { find, isPlace, lookFor } from "../../lib/find"
import * as places from "../../lib/places"

const found = (typed: string) => find(lookFor(typed), places)
/** The metro station of what stands first in the list. */
function firstStation(typed: string): string | undefined {
  const [first] = found(typed)
  return first && (isPlace(first) ? places.stationNear(first).station : first).name
}

test("a railway station is the one that was typed, also in Gujarati and Hindi", () => {
  for (const typed of ["ahmedabad railway station", "અમદાવાદ રેલવે સ્ટેશન", "अहमदाबाद रेलवे स्टेशन", "કાલુપુર રેલવે સ્ટેશન", "कालूपुर रेलवे स्टेशन", "અમદાવાદ જંકશન", "ahmdabad railway station"]) {
    expect(firstStation(typed), typed).toBe("Kalupur")
  }
  for (const typed of ["maninagar railway station", "મણિનગર રેલવે સ્ટેશન", "मणिनगर रेलवे स्टेशन"]) expect(firstStation(typed), typed).toBe("Apparel Park")
  for (const typed of ["sabarmati railway station", "સાબરમતી રેલવે સ્ટેશન", "साबरमती रेलवे स्टेशन"]) expect(firstStation(typed), typed).toBe("Sabarmati Railway Station")
})

test("words that sound different in English lead to the right place", () => {
  for (const typed of ["સાયન્સ સિટી", "साइंस सिटी", "science city"]) expect(firstStation(typed), typed).toBe("Thaltej Gam")
  for (const typed of ["ગાંધી આશ્રમ", "गांधी आश्रम", "gandhi asram"]) expect(firstStation(typed), typed).toBe("Ranip")
  for (const typed of ["હવાઈ મથક", "हवाई अड्डा", "એરપોર્ટ", "airport"]) expect(found(typed)[0].name, typed).toMatch(/International Airport/)
  for (const typed of ["મેમનગર", "मेमनगर", "memnagar"]) expect(found(typed)[0].name, typed).toBe("Memnagar")
})

test("of several places with one name, the one most people mean comes first", () => {
  expect(firstStation("vastrapur")).toBe("Gurukul Road") // the part of the city, not the small railway station
  expect(found("civil hospital")[0].name).toMatch(/Ahmedabad/) // the big one
})

test("a metro station comes before the places named after it", () => {
  for (const [typed, name] of [["gurukul", "Gurukul Road"], ["ગુરુકુળ", "Gurukul Road"], ["sector 1", "Sector-1"], ["paldi", "Paldi"], ["પાલડી", "Paldi"], ["thaltaj", "Thaltej"]]) {
    expect(isPlace(found(typed)[0]), typed).toBe(false)
    expect(firstStation(typed), typed).toBe(name)
  }
})

test("another name of a station leads to it, not to something on that road or with the letters in a word", () => {
  for (const [typed, name] of [["ashram road", "Old High Court"], ["gh road", "Sector-1"], ["acher", "Sabarmati"], ["koba highway", "Koba Circle"]]) {
    expect(isPlace(found(typed)[0]), typed).toBe(false)
    expect(firstStation(typed), typed).toBe(name)
  }
  // but a place that is called so is where it is
  for (const typed of ["IIMA", "Law Garden", "NFSU", "Sabarmati Ashram", "Bullet Train Hub"]) expect(isPlace(found(typed)[0]), typed).toBe(true)
})

test("letters by their Gujarati or Hindi names, and nothing twice", () => {
  expect(found("આઈઆઈએમ")[0].name).toMatch(/IIM/)
  for (const typed of ["hospital", "sabarmati", "ગાંધી આશ્રમ"]) expect(new Set(found(typed)).size, typed).toBe(found(typed).length)
  expect(found("qqqqqq")).toEqual([])
})

test("until the places have loaded, stations are found", () => {
  expect(find("kalupur", null)[0].name).toBe("Kalupur")
  expect(find("thaltaj", null)[0].name).toBe("Thaltej")
})

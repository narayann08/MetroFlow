/**
 * words.test.ts: the three languages say the same things, and the names in them.
 */

import { expect, test } from "vitest"
import { stations } from "../../lib/metro/metroData"
import { LANGUAGES, textIn } from "../../lib/words"

const all = LANGUAGES.map(({ id }) => textIn(id))
const [en, gu, hi] = all

test("a text with something to fill in uses all of it, in every language", () => {
  for (const text of all) {
    const said = {
      nextStop: text.nextStop("AAA", "BBB"),
      between: text.between("AAA", "BBB"),
      ride: text.ride("AAA", "BBB"),
      placeNote: text.placeNote("AAA", "BBB", "CCC"),
      nearestIs: text.nearestIs("AAA", "BBB"),
      tripMessage: text.tripMessage("AAA", "BBB", "CCC", "DDD"),
      trainMessage: text.trainMessage("AAA", "BBB"),
      meetLeave: text.meetLeave("AAA", "BBB", "CCC"),
      meetAt: text.meetAt("AAA", "BBB"),
      meetSame: text.meetSame("AAA", "BBB"),
      giftBus: text.giftBus("AAA", "BBB"),
      thenTo: text.thenTo("AAA", "BBB", false),
      lastTrain: text.lastTrain("AAA", "BBB"),
      fareOfTrip: text.fareOfTrip("AAA", "BBB"),
    }
    for (const [name, line] of Object.entries(said)) {
      expect(line, `${text.language} ${name}`).toContain("AAA")
      expect(line, `${text.language} ${name}`).toContain("BBB")
      expect(line, `${text.language} ${name}`).not.toMatch(/undefined|null|\[object/)
    }
  }
})

test("how late a measured train is", () => {
  expect([-2, 0, 1].map(en.late)).toEqual(["2\u00a0min ahead of the timetable", "On time", "1\u00a0min behind the timetable"])
  for (const text of all) {
    expect(new Set([-3, 0, 3].map(text.late)).size, text.language).toBe(3)
    expect(text.lateMessage("AAA", "BBB", text.late(3))).toMatch(/AAA.*BBB.*3/)
  }
})

test("a whole hour has no minutes beside it", () => {
  expect([45, 60, 75].map(en.minutes)).toEqual(["45\u00a0min", "1\u00a0h", "1\u00a0h 15\u00a0min"])
  for (const text of all) expect(text.minutes(120), text.language).not.toMatch(/0/)
})

test("times that GMRC doesn't print say about in every language", () => {
  expect(en.said("14:42", true)).toBe("about\u00a02:42\u00a0pm")
  expect(en.said("14:42", false)).toBe("2:42\u00a0pm")
  for (const text of all) expect(text.said("14:42", true)).toContain(text.about)
  expect(en.saidAll(["18:20", "18:26"], [true, true])).toBe("about 6:20\u00a0pm and 6:26\u00a0pm")
  expect(en.saidAll(["18:20", "18:26"], [false, true])).toBe("6:20\u00a0pm and about\u00a06:26\u00a0pm")
})

test("no text calls a train live, or promises minutes saved", () => {
  for (const text of all) {
    const words = JSON.stringify(text).toLowerCase()
    expect(words).not.toMatch(/minutes saved|faster than|real-time|live tracking/)
  }
})

test("stations and the ends of trains have their names in each language", () => {
  expect([en.name(stations.paldi), gu.name(stations.paldi), hi.name(stations.paldi)]).toEqual(["Paldi", "પાલડી", stations.paldi.nameHi])
  expect(en.ends("Koteshwar Road, Mahatma Mandir or GIFT City")).toBe("Koteshwar Road, Mahatma Mandir or GIFT City")
  expect(gu.ends("Koteshwar Road or APMC")).toBe(`${stations.koteshwar_road.nameGu} ${gu.or} ${stations.apmc.nameGu}`)
})

test("distances are rounded, and never nothing", () => {
  expect([3, 518, 1026, 1840, 12_400].map(en.distance)).toEqual(["about 50\u00a0m", "about 500\u00a0m", "about 1\u00a0km", "about 1.8\u00a0km", "about 12\u00a0km"])
})

test("a holiday says which day it is on, and a sentence starts and ends like one", () => {
  for (const text of all) {
    const days = (["today", "tomorrow", "other"] as const).map((day) => text.holiday("AAA", day))
    expect(new Set(days).size, text.language).toBe(3)
    for (const day of days) expect(day).toContain("AAA")
  }
  expect(en.sentence("about 5 min")).toBe("About 5 min.")
  expect(hi.sentence(hi.metroNow)).toMatch(/।$/)
})

/**
 * station-pages.test.ts: what the pages for search engines say is what the page with the map says.
 */

import { expect, test } from "vitest"
import { DAY_KINDS, fareBetween } from "../../lib/guide"
import { stationBoard } from "../../lib/metro-board"
import { LINE_IDS } from "../../lib/metro-lines"
import { stations } from "../../lib/metro/metroData"
import { lineStations } from "../../lib/metro/segmentTimings"
import { schedulesByStation } from "../../lib/metro/timetable"
import { firstAndLast, howOften, linesAt, slugOf, stationBySlug } from "../../lib/station-pages"

const all = Object.values(stations)
test("every station has an address of its own", () => {
  expect(new Set(all.map(slugOf)).size).toBe(54)
  for (const station of all) {
    expect(slugOf(station)).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(stationBySlug(slugOf(station))).toBe(station)
  }
  expect(slugOf(stations.stadium)).toBe("s-p-stadium")
  expect(stationBySlug("nowhere")).toBeUndefined()
})

test("the first and the last trains are the same on every kind of day, so the pages need only one table", () => {
  for (const line of LINE_IDS) {
    lineStations[line].forEach((id, index) => {
      for (const next of [lineStations[line][index - 1], lineStations[line][index + 1]].filter(Boolean)) {
        for (const kind of DAY_KINDS) expect(firstAndLast(id, next, kind), `${id} to ${next}, ${kind}`).toEqual(firstAndLast(id, next))
      }
    })
  }
})

test("they are the ones on the board of the station", () => {
  for (const station of all) {
    for (const row of stationBoard(station.id, "2026-12-28", "00:00")) {
      const reaches = firstAndLast(station.id, row.nextStop)
      const first = reaches.map((reach) => reach.first).sort()[0]
      const last = reaches.map((reach) => reach.last).sort().at(-1)
      expect([first, last], `${station.id} to ${row.nextStop}`).toEqual([row.next[0], row.last])
      expect(reaches.find((reach) => reach.first === first)!.isFirstAbout).toBe(row.isAbout[0])
      expect(reaches.find((reach) => reach.last === last)!.isLastAbout).toBe(row.isLastAbout)
    }
  }
})

test("a trip costs the same both ways", () => {
  for (const from of all) for (const to of all) expect(fareBetween(from, to), `${from.id} to ${to.id}`).toBe(fareBetween(to, from))
})

test("from Paldi, the last train to Gandhinagar leaves before the last one to Koteshwar Road", () => {
  const [{ before, after, reaches }] = linesAt(stations.paldi)
  expect([before?.name, after?.name]).toEqual(["Shreyas", "Gandhigram"])
  expect(reaches.map(({ to }) => to.name)).toEqual(["Koteshwar Road", "Mahatma Mandir", "GIFT City", "APMC"])
  const [koteshwar, mandir, gift] = reaches
  expect(koteshwar.last).toBe("23:19")
  expect(mandir.last < koteshwar.last && gift.last < mandir.last).toBe(true)
  expect([mandir.isLastAbout, gift.isLastAbout]).toEqual([false, false]) // in GMRC's timetable
})

test("a line that ends at a station leads one way only", () => {
  const [{ before, reaches }] = linesAt(stations.thaltej_gam)
  expect(before).toBeNull()
  expect(reaches.map(({ to }) => to.name)).toEqual(["Vastral Gam"])
  expect(linesAt(stations.old_high_court).map(({ line }) => line)).toEqual(["blue", "red"])
})

test("how often trains run is said with GMRC's figures", () => {
  expect(howOften("blue")[0]).toContain("every 5 to 6 minutes from 8 to 11\u00a0am")
  expect(howOften("red")[0]).toContain("Every 12 minutes, and every 20 after 10\u00a0pm")
  expect(howOften("green")[0]).toContain("About every 24 minutes")
  expect(howOften("green")[1]).toBe("One more train leaves Mahatma Mandir at 9:00\u00a0pm, and one Koteshwar Road at 9:20\u00a0pm.")
  const toGift = (schedulesByStation.get("gnlu") ?? []).filter((train) => (!train.dayType || train.dayType === "Mon-Fri") && train.stations.at(-1) === "gift_city")
  expect(toGift).toHaveLength(8)
  for (const line of LINE_IDS) expect(howOften(line).join(" ")).not.toMatch(/undefined|null/)
})

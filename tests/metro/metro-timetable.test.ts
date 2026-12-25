/**
 * metro-timetable.test.ts: all trains of a day at a station: the same ones as on its board, hour
 * by hour, with where they end and how often Blue Line trains run.
 */

import { expect, test } from "vitest"
import { DAY_KINDS, type DayKind } from "../../lib/guide"
import { addMinutes } from "../../lib/format"
import { stationBoard } from "../../lib/metro-board"
import { dayTimetable } from "../../lib/metro-timetable"
import { stations } from "../../lib/metro/metroData"

const DATES: Record<DayKind, string> = { "Mon-Fri": "2026-12-23", Saturday: "2026-12-26", Sunday: "2026-12-27" }
const timesOf = (from: string, next: string, kind: DayKind) => dayTimetable(from, next, kind).hours.flatMap(({ trains }) => trains.map(({ time }) => time))

test("the first and the last train of every station are the ones of its board, on every kind of day", () => {
  for (const kind of DAY_KINDS) {
    for (const { id } of Object.values(stations)) {
      for (const row of stationBoard(id, DATES[kind], "00:00")) {
        const times = timesOf(id, row.nextStop, kind)
        expect(times.slice(0, 3)).toEqual(row.next)
        expect(times.at(-1)).toBe(row.last)
      }
    }
  }
})

test("every train of the day is there, in order and under its own hour", () => {
  const { hours } = dayTimetable("paldi", "gandhigram", "Mon-Fri")
  const times = hours.flatMap(({ trains }) => trains.map(({ time }) => time))
  expect(times).toEqual([...times].sort())
  for (const { hour, trains } of hours) for (const { time } of trains) expect(time.slice(0, 2)).toBe(hour.slice(0, 2))
  // one after the other, the board leads through the same trains
  const seen: string[] = []
  for (let now = "00:00"; ; ) {
    const row = stationBoard("paldi", DATES["Mon-Fri"], now).find(({ nextStop }) => nextStop === "gandhigram")!
    if (row.isNextDay) break
    seen.push(row.next[0])
    now = addMinutes(row.next[0], 1)
  }
  expect(times).toEqual(seen)
})

test("where the trains end, that of most trains first", () => {
  expect(dayTimetable("paldi", "gandhigram", "Sunday").ends).toEqual(["koteshwar_road", "mahatma_mandir", "gift_city"])
  expect(dayTimetable("gandhigram", "paldi", "Sunday").ends).toEqual(["apmc"])
  expect(dayTimetable("thaltej_gam", "thaltej", "Sunday").ends).toEqual(["vastral_gam"])
})

test("Blue Line hours say how often trains run, also where that changes within the hour, and other lines don't", () => {
  const everyAt = (from: string, next: string, kind: DayKind) => Object.fromEntries(dayTimetable(from, next, kind).hours.map(({ hour, every }) => [hour, every]))
  const start = everyAt("thaltej_gam", "thaltej", "Mon-Fri")
  expect(start["08:00"]).toEqual(["5 to 6"])
  expect(start["12:00"]).toEqual(["10"])
  // a train that starts at 7:50 is still followed by the next one after 10 minutes when it is here
  expect(everyAt("amraiwadi", "rabari_colony", "Mon-Fri")["08:00"]).toEqual(["10", "5 to 6"])
  expect(Object.values(everyAt("paldi", "gandhigram", "Mon-Fri")).flat()).toEqual([])
})

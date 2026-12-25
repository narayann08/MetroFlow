/**
 * metro-board.test.ts: the next trains at a station: a row for each line and direction, named
 * like the platform signs, and how often trains run on the Blue Line, whose times are estimates.
 */

import { expect, test } from "vitest"
import { addMinutes } from "../../lib/format"
import { stationBoard, type BoardRow } from "../../lib/metro-board"
import { isAboutTrain, minuteAt } from "../../lib/metro-trip"
import { stations } from "../../lib/metro/metroData"
import { trainSchedules } from "../../lib/metro/timetable"

const WEDNESDAY = "2026-12-23"
const SATURDAY = "2026-12-26"
const SUNDAY = "2026-12-27"
const RED_LINE_NORTH = "Koteshwar Road, Mahatma Mandir or GIFT City"

const board = (stationId: string, time = "17:30", date = WEDNESDAY) => stationBoard(stationId, date, time)
const signs = (stationId: string) => board(stationId).map((row) => [row.line, row.towards])

function rowOf(rows: BoardRow[], line: string, towards: string): BoardRow {
  const row = rows.find((one) => one.line === line && one.towards === towards)
  if (!row) throw new Error(`no ${line} row towards ${towards}`)
  return row
}

test("a row for each line and direction, and none past the end of a line", () => {
  expect(signs("old_high_court")).toEqual([
    ["blue", "Vastral Gam"],
    ["blue", "Thaltej Gam"],
    ["red", RED_LINE_NORTH],
    ["red", "APMC"],
  ])
  expect(signs("thaltej_gam")).toEqual([["blue", "Vastral Gam"]])
  expect(signs("vastral_gam")).toEqual([["blue", "Thaltej Gam"]])
  expect(signs("apmc")).toEqual([["red", RED_LINE_NORTH]])
  expect(signs("mahatma_mandir")).toEqual([["green", "APMC"]])
  expect(signs("gift_city")).toEqual([["purple", "APMC"]])
  expect(signs("no_such_station")).toEqual([])
})

test("where lines meet, a row names only the places its trains go to", () => {
  expect(signs("koteshwar_road")).toEqual([
    ["red", "APMC"],
    ["green", "Mahatma Mandir or GIFT City"],
  ])
  expect(signs("koba_gam")).toEqual([
    ["green", "Mahatma Mandir or GIFT City"],
    ["green", "APMC"],
  ])
  expect(signs("gnlu")).toEqual([
    ["green", "Mahatma Mandir"],
    ["green", "APMC"],
    ["purple", "GIFT City"],
  ])
  expect(signs("raysan")).toEqual([
    ["green", "Mahatma Mandir"],
    ["green", "APMC"],
  ])
  expect(signs("pdpu")).toEqual([
    ["purple", "GIFT City"],
    ["purple", "APMC"],
  ])
})

test("every line has its next trains, and the Blue Line says how often they run", () => {
  expect(board("vadaj", "12:00")).toMatchObject([
    { line: "red", towards: RED_LINE_NORTH, next: ["12:10", "12:23", "12:34"], every: null, isNextDay: false, last: "23:32", isAbout: [false, true, false], isLastAbout: true },
    { line: "red", towards: "APMC", next: ["12:01", "12:14", "12:25"], every: null, isNextDay: false, last: "23:13", isAbout: [true, false, true], isLastAbout: true },
  ])
  // the rush from 5 to 8 pm: 33 trains in 180 minutes
  expect(board("thaltej_gam")).toMatchObject([
    { line: "blue", towards: "Vastral Gam", next: ["17:33", "17:38", "17:44"], every: "5 to 6", isNextDay: false, last: "23:00", isAbout: [true, true, true], isLastAbout: true },
  ])
})

test("at GNLU the few trains to GIFT City stand on their own, hours apart", () => {
  const [mahatmaMandir, , giftCity] = board("gnlu", "10:30")
  expect(giftCity.next).toEqual(["16:06", "16:53", "18:06"])
  expect(mahatmaMandir.next).toEqual(["10:38", "11:02", "11:26"])
  expect(rowOf(board("gnlu", "18:30"), "purple", "GIFT City")).toMatchObject({ next: ["18:57"], last: "18:57", isNextDay: false })
})

test("after its last train a row has the next day's first one, and the other rows go on", () => {
  const rows = board("old_high_court", "23:22")
  expect(rowOf(rows, "blue", "Vastral Gam")).toMatchObject({ next: ["06:35"], every: null, isNextDay: true, last: null, isAbout: [true] })
  expect(rowOf(rows, "red", "APMC")).toMatchObject({ next: ["06:37"], isNextDay: true, last: null })
  expect(rowOf(rows, "red", "Koteshwar Road")).toMatchObject({ next: ["23:24"], isNextDay: false, last: "23:24" })
  expect(rowOf(rows, "blue", "Thaltej Gam")).toMatchObject({ next: ["23:30"], every: null, last: "23:30" }) // no train comes after it
})

test("each train of a row says where it ends", () => {
  const north = rowOf(board("paldi", "17:55"), "red", RED_LINE_NORTH)
  expect(north.ends).toHaveLength(north.next.length)
  expect(north).toMatchObject({ lastEnd: "Koteshwar Road", last: "23:19" })
  expect(north.ends).toContain("GIFT City") // the 6:15 pm
  expect(rowOf(board("paldi", "21:30"), "red", "Koteshwar Road")).toMatchObject({ ends: ["Koteshwar Road", "Koteshwar Road", "Koteshwar Road"] })
  expect(rowOf(board("paldi", "23:30"), "red", RED_LINE_NORTH)).toMatchObject({ isNextDay: true, lastEnd: null })
})

/** The train that the row names is really there at that minute, and ends where the row says. */
function isTrainOf(row: BoardRow, stationId: string): boolean {
  const train = trainSchedules.find(({ id }) => id === row.trainId)
  if (!train || stations[train.stations[train.stations.length - 1]].name !== row.ends[0]) return false
  const minutes = Number(row.next[0].slice(0, 2)) * 60 + Number(row.next[0].slice(3))
  return minuteAt(train, stationId) === minutes
}

test("every row of every station is right at any time of day", () => {
  const wrong: string[] = []
  for (const id of Object.keys(stations)) {
    for (const date of [WEDNESDAY, SATURDAY, SUNDAY]) {
      for (const time of ["00:00", "05:59", "08:30", "14:40", "18:20", "21:59", "22:50", "23:59"]) {
        const rows = stationBoard(id, date, time)
        // a train that ends here is no train to board
        const lines = new Set(stations[id].lines)
        if (rows.length === 0 || rows.some((row) => !lines.has(row.line))) wrong.push(`${id} ${date} ${time}: lines`)
        for (const row of rows) {
          const isRight =
            row.towards !== "" &&
            row.towards !== stations[id].name &&
            row.isAbout.length === row.next.length &&
            row.isAbout[0] === isAboutTrain(row.trainId) &&
            row.isAbout.every((isAbout) => (row.line === "blue" ? isAbout : row.line === "red" || !isAbout)) &&
            (row.every === null || row.line === "blue") &&
            row.next.length > 0 &&
            row.ends.length === row.next.length &&
            row.ends.every((end) => row.towards.includes(end)) &&
            row.next.length <= (row.isNextDay ? 1 : 3) &&
            isTrainOf(row, id) &&
            row.isNextDay === (row.last === null) &&
            (row.isNextDay || row.next.every((next, index) => (index === 0 ? next >= time : next > row.next[index - 1]))) &&
            (row.last === null || row.next.every((next) => next <= row.last!))
          if (!isRight) wrong.push(`${id} ${date} ${time} ${JSON.stringify(row)}`)
        }
      }
    }
  }
  expect(wrong).toEqual([])
})

test("no train in the timetable is missing from the boards or made up", () => {
  // Raysan has one line, so its two rows must hold every train that stops there
  const times = (towards: string) => {
    const all: string[] = []
    for (let time = "00:00"; ; ) {
      const row = rowOf(board("raysan", time), "green", towards)
      if (row.isNextDay) return all
      all.push(row.next[0])
      time = addMinutes(row.next[0], 1)
    }
  }
  const stops = trainSchedules.flatMap((train) => {
    const index = train.stations.indexOf("raysan")
    if (index === -1) return []
    const [hours, minutes] = train.startTime.split(":").map(Number)
    const at = hours * 60 + minutes + train.stationTimes[index]
    const time = `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`
    return [{ time, end: train.stations[train.stations.length - 1] }]
  })
  const timesTo = (end: string) =>
    stops
      .filter((stop) => stop.end === end)
      .map((stop) => stop.time)
      .sort()
  expect(times("Mahatma Mandir")).toEqual(timesTo("mahatma_mandir"))
  expect(times("APMC")).toEqual(timesTo("apmc"))
})

/**
 * metro-trip.test.ts: what the website says about a metro trip: trains, minutes, last train
 * and line names, on a weekday, a Saturday, a Sunday and after the last train. First for
 * stations on the Blue and Red Lines, then for any two stations, up to Gandhinagar and GIFT City.
 */

import { expect, test } from "vitest"
import { blueLineEvery } from "../../lib/metro-frequency"
import { arrivesAbout, leavesAbout, metroTrip, type MetroTrip } from "../../lib/metro-trip"
import { stations } from "../../lib/metro/metroData"
import { lineStations, trainSchedules } from "../../lib/metro/timetable"

const WEDNESDAY = "2026-12-23"
const SATURDAY = "2026-12-26"
const SUNDAY = "2026-12-27"

/** On the Blue and Red Lines. */
const STATIONS = [
  ...["thaltej", "doordarshan_kendra", "gujarat_university", "commerce_six_road", "old_high_court", "kalupur", "amraiwadi"],
  ...["apmc", "rajiv_nagar", "paldi", "gandhigram", "vadaj", "sabarmati_railway_station"],
]

function trip(from: string, to: string, date: string, time: string) {
  const found = metroTrip(from, to, date, time)
  if (!found) throw new Error(`no metro trip from ${from} to ${to}`)
  return found
}

/** Which of the next trains say "about" when they leave, and when they get there. */
const abouts = ({ ways }: MetroTrip) => [ways.map(leavesAbout), ways.map(arrivesAbout)]

test("a direct Red Line trip has clock times, exact minutes and no change", () => {
  const found = trip("vadaj", "apmc", WEDNESDAY, "12:00")
  expect(found).toMatchObject({ next: ["12:01", "12:14", "12:25"], every: null, isNextDay: false, last: "23:13", minutes: 22, fare: 15 })
  expect(abouts(found)).toEqual([[true, false, true], [true, false, true]]) // GMRC prints only the train at 12:14, from Mahatma Mandir
  expect(found.legs).toHaveLength(1)
  expect(found.legs[0]).toMatchObject({ line: "Red Line", towards: "APMC" })
  expect(found.legs[0].stops.map((stop) => stop.name)).toEqual([
    ...["Vijay Nagar", "Usmanpura", "Old High Court", "Gandhigram", "Paldi", "Shreyas", "Rajiv Nagar", "Jivraj Park", "APMC"],
  ])
})

test("a train that leaves in this very minute is still at the platform, and a minute later it is gone", () => {
  expect(trip("vadaj", "apmc", WEDNESDAY, "12:01").next).toEqual(["12:01", "12:14", "12:25"])
  expect(trip("vadaj", "apmc", WEDNESDAY, "12:02").next).toEqual(["12:14", "12:25", "12:38"])
})

test("a trip from the Blue Line has times worked out from GMRC's chart, and says how often trains run", () => {
  // every 10 minutes from Thaltej Gam at that hour, and 2 minutes to Thaltej
  const found = trip("thaltej", "paldi", WEDNESDAY, "14:40")
  expect(found).toMatchObject({ next: ["14:42", "14:52", "15:02"], every: "10", last: "23:02", fare: 15 })
  expect(abouts(found)).toEqual([[true, true, true], [true, true, true]])
  expect(found.legs.map((leg) => [leg.line, leg.towards, leg.stops.length, leg.stops.at(-1)?.name])).toEqual([
    ["Blue Line", "Vastral Gam", 6, "Old High Court"],
    ["Red Line", "APMC", 2, "Paldi"],
  ])
})

test("a trip that only ends on the Blue Line leaves at the Red Line's clock times", () => {
  const found = trip("apmc", "gujarat_university", WEDNESDAY, "12:00")
  expect(found).toMatchObject({ next: ["12:01", "12:13", "12:25"], every: null })
  expect(abouts(found)).toEqual([[true, false, true], [true, true, true]])
  expect(found.legs[1]).toMatchObject({ line: "Blue Line", towards: "Thaltej Gam" })
})

test("the frequency beside Blue Line times is the gap between them, at every station all day", () => {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  const wrong: string[] = []
  for (const [index, from] of lineStations.blue.entries()) {
    for (const to of [lineStations.blue[index + 1], lineStations.blue[index - 1]]) {
      for (let at = 375; to && at < 1380; at += 7) {
        const time = `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`
        const { every, next } = trip(from, to, WEDNESDAY, time)
        if (every === null || next.length < 2) continue
        const range = every.split(" to ").map(Number)
        const gap = minutes(next[1]) - minutes(next[0])
        if (gap < range[0] - 1 || gap > range[range.length - 1] + 1) wrong.push(`${from} ${time}: every ${every}, ${next.join(" ")}`)
      }
    }
  }
  expect(wrong).toEqual([])
})

test("the frequency is GMRC's for that day and hour", () => {
  const at = (day: string, time: string) => trip("thaltej", "kalupur", day, time).every
  expect(["06:30", "07:59", "08:00", "10:59", "11:00", "17:00", "20:00", "22:00"].map((time) => at(WEDNESDAY, time))).toEqual([
    ...["20", "5 to 6", "5 to 6", "10", "10", "5 to 6", "10", "20"],
  ])
  expect([at(SATURDAY, "09:00"), at(SATURDAY, "14:00"), at(SATURDAY, "22:30")]).toEqual(["10", "12", "20"])
  expect([at(SUNDAY, "09:00"), at(SUNDAY, "14:00"), at(SUNDAY, "06:30")]).toEqual(["12", "12", "20"])
  expect(blueLineEvery("Mon-Fri", 19 * 60 + 59)).toBe("5 to 6")
})

test("on weekdays the Blue Line runs until GMRC's 11 pm, not the copied 10:44", () => {
  expect(trip("thaltej", "kalupur", WEDNESDAY, "22:30")).toMatchObject({ next: ["22:42", "23:02"], every: "20", isNextDay: false, last: "23:02" })
  expect(trip("thaltej", "kalupur", WEDNESDAY, "22:43")).toMatchObject({ next: ["23:02"], every: null, last: "23:02" }) // nothing comes after it
  expect(trip("thaltej", "kalupur", WEDNESDAY, "23:03")).toMatchObject({ next: ["06:22", "06:42", "07:02"], every: null, isNextDay: true, last: null })
})

test("the next train has a time at every stop, and one for getting there", () => {
  const direct = trip("vadaj", "apmc", WEDNESDAY, "12:00")
  expect(direct.arrives[0]).toBe("12:23")
  expect(direct.legs[0].departs).toBe("12:01")
  expect(direct.legs[0].times).toHaveLength(direct.legs[0].stops.length)
  expect(direct.legs[0].times.at(-1)).toBe("12:23")
  const [first, second] = trip("thaltej", "paldi", WEDNESDAY, "14:40").legs
  expect(first.departs).toBe("14:42")
  expect(first.times.at(-1)).toBe("14:55") // 13 minutes to Old High Court
  expect(second.departs > first.times.at(-1)!).toBe(true)
})

test("after the last train it is the first one of the next day", () => {
  expect(trip("vadaj", "apmc", WEDNESDAY, "23:12")).toMatchObject({ next: ["23:13"], isNextDay: false })
  const over = trip("vadaj", "apmc", WEDNESDAY, "23:14")
  expect(over).toMatchObject({ isNextDay: true, last: null })
  expect(over.next[0]).toBe("06:29") // GMRC's first one, 6:16 from Koteshwar Road
})

test("after 10 pm the Red Line runs every 20 minutes, not every 12 as in the copied timetable", () => {
  expect(trip("apmc", "paldi", WEDNESDAY, "22:00")).toMatchObject({ next: ["22:10", "22:30", "22:50"], last: "23:10" })
  expect(trip("koteshwar_road", "paldi", SUNDAY, "22:05")).toMatchObject({ next: ["22:20", "22:40", "23:00"], last: "23:00" })
})

test("before the first train it says that the next one is the first", () => {
  expect(trip("thaltej", "kalupur", SUNDAY, "05:00")).toMatchObject({ next: ["06:22", "06:42", "07:02"], every: null, isFirst: true, isNextDay: false })
  expect(trip("thaltej", "kalupur", SUNDAY, "06:23")).toMatchObject({ next: ["06:42", "07:02", "07:14"], every: "20", isFirst: false })
  expect(trip("apmc", "paldi", SUNDAY, "05:00")).toMatchObject({ next: ["06:20", "06:32", "06:45"], isFirst: true })
})

test("a train to Gandhinagar or GIFT City is a Red Line train until Koteshwar Road", () => {
  for (const time of ["07:30", "12:00", "15:20", "17:20"]) {
    for (const [from, to] of [["old_high_court", "vadaj"], ["thaltej", "vadaj"], ["paldi", "sabarmati_railway_station"]]) {
      expect(trip(from, to, WEDNESDAY, time).legs.at(-1)).toMatchObject({ line: "Red Line", towards: "Koteshwar Road, Mahatma Mandir or GIFT City" })
    }
  }
})

test("only the places that trains still go to that day are named", () => {
  const towards = (time: string) => trip("paldi", "vadaj", WEDNESDAY, time).legs[0].towards
  expect(towards("18:00")).toBe("Koteshwar Road, Mahatma Mandir or GIFT City") // the last one to GIFT City is at 6:15
  expect(towards("18:16")).toBe("Koteshwar Road or Mahatma Mandir")
  expect(towards("20:55")).toBe("Koteshwar Road") // the last one to Mahatma Mandir was at 8:54
  expect(towards("23:50")).toBe("Koteshwar Road, Mahatma Mandir or GIFT City") // the next day's
  expect(trip("paldi", "infocity", WEDNESDAY, "12:00").legs[0].towards).toBe("Mahatma Mandir")
})

test("every northbound train stops at every Red Line station and ends where we say", () => {
  const north = trainSchedules.filter((train) => train.line !== "blue" && train.stations[0] === "apmc")
  expect(new Set(north.map((train) => train.stations.at(-1)))).toEqual(new Set(["koteshwar_road", "mahatma_mandir", "gift_city"]))
  for (const train of north) expect(train.stations.slice(0, lineStations.red.length)).toEqual(lineStations.red)
})

/** GMRC's own lookup, 24 Dec 2026: https://www.gujaratmetrorail.com/ahmedabad/route-and-fares/ */
test.each([
  ["thaltej", "paldi", 29, 15],
  ["kalupur", "thaltej", 24, 15],
  ["vadaj", "apmc", 21, 15],
  ["sabarmati_railway_station", "kalupur", 31, 15],
  ["doordarshan_kendra", "amraiwadi", 29, 20],
  ["apmc", "gujarat_university", 30, 15],
])("%s to %s: on average within 5 minutes of GMRC's %i, and its fare", (from, to, minutes, fare) => {
  // one trip can be longer or shorter, by the wait at the change
  const found = [WEDNESDAY, SATURDAY, SUNDAY].flatMap((day) => ["09:00", "10:20", "12:00", "15:40", "18:00", "21:00"].map((time) => trip(from, to, day, time)))
  const average = found.reduce((sum, one) => sum + one.minutes, 0) / found.length
  expect(Math.abs(average - minutes)).toBeLessThanOrEqual(5)
  for (const one of found) expect(one.fare).toBe(fare)
})

test("every trip between our stations has an answer at any time of day", () => {
  const wrong: string[] = []
  for (const from of STATIONS) {
    for (const to of STATIONS.filter((id) => id !== from)) {
      for (const day of [WEDNESDAY, SATURDAY, SUNDAY]) {
        for (const time of ["00:00", "06:25", "08:30", "14:40", "21:59", "22:00", "22:45", "23:59"]) {
          const found = trip(from, to, day, time)
          const isRight =
            found.minutes >= 1 && // whole and not NaN
            found.minutes <= 60 &&
            found.legs.length <= 2 &&
            found.legs.at(-1)?.stops.at(-1)?.id === to &&
            found.next.length > 0 &&
            found.arrives.length === found.next.length &&
            (found.legs.length === 1 || found.legs[0].stops.at(-1)?.id === "old_high_court")
          if (!isRight) wrong.push(`${from} ${to} ${day} ${time}`)
        }
      }
    }
  }
  expect(wrong).toEqual([])
}, 30_000) // a second here, longer on a busy machine

const rides = (found: MetroTrip) => found.legs.map((leg) => [leg.lineId, leg.line, leg.towards, leg.stops.at(-1)?.name])

test("a train that goes on along another line is one ride, named after the platform where it starts", () => {
  expect(rides(trip("paldi", "infocity", WEDNESDAY, "12:00"))).toEqual([["red", "Red Line", "Mahatma Mandir", "Infocity"]])
  expect(rides(trip("infocity", "paldi", WEDNESDAY, "12:00"))).toEqual([["green", "Yellow Line", "APMC", "Paldi"]])
  expect(rides(trip("gift_city", "paldi", WEDNESDAY, "12:00"))).toEqual([["purple", "Purple Line", "APMC", "Paldi"]])
  expect(rides(trip("koteshwar_road", "gift_city", WEDNESDAY, "12:00"))).toEqual([["green", "Yellow Line", "GIFT City", "GIFT City"]])
  // both kinds of trains stop there
  expect(rides(trip("paldi", "koba_gam", WEDNESDAY, "12:00"))).toEqual([["red", "Red Line", "Mahatma Mandir or GIFT City", "Koba Gam"]])
})

test("the same line works both ways", () => {
  expect(rides(trip("sector_24", "raysan", WEDNESDAY, "12:00"))).toEqual([["green", "Yellow Line", "APMC", "Raysan"]])
  expect(rides(trip("raysan", "sector_24", WEDNESDAY, "12:00"))).toEqual([["green", "Yellow Line", "Mahatma Mandir", "Sector 24"]])
  expect(rides(trip("pdpu", "gift_city", WEDNESDAY, "12:00"))).toEqual([["purple", "Purple Line", "GIFT City", "GIFT City"]])
  expect(rides(trip("gift_city", "pdpu", WEDNESDAY, "12:00"))).toEqual([["purple", "Purple Line", "APMC", "PDEU"]])
})

test("from the Blue Line to GIFT City it names the few trains that go there, never 'every 10 min'", () => {
  const found = trip("thaltej", "gift_city", WEDNESDAY, "10:00")
  expect(found).toMatchObject({ next: ["15:12", "15:52", "17:13"], arrives: ["16:12", "16:59", "18:12"], every: null, last: "18:02", minutes: 60, fare: 30 })
  expect(found.legs[1].departs).toBe("15:30") // GMRC's own time at Old High Court
  expect(rides(found)).toEqual([
    ["blue", "Blue Line", "Vastral Gam", "Old High Court"],
    ["red", "Red Line", "GIFT City", "GIFT City"],
  ])
  for (const day of [WEDNESDAY, SATURDAY, SUNDAY]) {
    for (let hour = 6; hour < 24; hour++) {
      expect(trip("kalupur", "pdpu", day, `${String(hour).padStart(2, "0")}:10`).every, `${day} ${hour}`).toBeNull()
    }
  }
})

test("a change to the Purple Line has only the trains that meet one", () => {
  const found = trip("sector_1", "pdpu", SUNDAY, "11:00")
  expect(found).toMatchObject({ next: ["15:33", "16:23", "17:36"], every: null, last: "18:25", isLastAbout: false })
  expect(abouts(found).flat()).not.toContain(true)
  expect(rides(found)).toEqual([
    ["green", "Yellow Line", "APMC", "GNLU"],
    ["purple", "Purple Line", "GIFT City", "PDEU"],
  ])
})

test("trains to Gandhinagar run all day, so every Blue Line train will do until the evening", () => {
  // the first two still meet the same train at Old High Court, at 3:18 pm
  expect(trip("thaltej", "infocity", WEDNESDAY, "14:40")).toMatchObject({ next: ["14:42", "14:52", "15:02"], arrives: ["16:03", "16:03", "16:03"], every: "10", last: "20:42" })
  // then the last one is an hour after the one before
  expect(trip("thaltej", "infocity", WEDNESDAY, "19:50")).toMatchObject({ next: ["20:42"], every: null, last: "20:42" })
})

test("after the last train to Gandhinagar or GIFT City it is the next day's, while others still run", () => {
  expect(trip("thaltej", "gift_city", WEDNESDAY, "19:00")).toMatchObject({ next: ["06:42", "07:22", "07:52"], every: null, isNextDay: true, last: null })
  expect(trip("paldi", "infocity", SUNDAY, "21:00")).toMatchObject({ next: ["06:29", "07:07", "07:32"], isNextDay: true, last: null })
  expect(trip("paldi", "vadaj", SUNDAY, "21:00")).toMatchObject({ isNextDay: false })
})

/** True for an answer that goes from one station to the other, stop by stop, with trains still to come. */
function makesSense(found: MetroTrip, from: string, to: string, time: string): boolean {
  const way = [from, ...found.legs.flatMap((leg) => leg.stops.map((stop) => stop.id))]
  const isTimely = found.next.every((next, index) => {
    if (found.arrives[index] <= next) return false
    return index > 0 ? next > found.next[index - 1] : found.isNextDay || next >= time
  })
  // the times of the ride go up from stop to stop, and the second train leaves after the first one is there
  const clocks = found.legs.flatMap((leg) => [leg.departs, ...leg.times])
  return (
    way.at(-1) === to &&
    new Set(way).size === way.length &&
    way.slice(1).every((id, index) => areNeighbours(way[index], id)) && // no stop left out
    found.legs.length <= 2 &&
    found.legs.every((leg) => leg.towards !== "") &&
    found.fare > 0 &&
    Number.isInteger(found.minutes) &&
    found.minutes >= way.length - 1 && // stations are at least a minute apart
    found.minutes <= 120 &&
    (found.every === null || found.legs[0].lineId === "blue") &&
    found.next.length > 0 &&
    isTimely &&
    clocks[0] === found.next[0] &&
    clocks.at(-1) === found.arrives[0] &&
    clocks.every((clock, index) => index === 0 || clock > clocks[index - 1])
  )
}

const areNeighbours = (a: string, b: string) =>
  Object.values(lineStations).some((line) => line.includes(a) && line.includes(b) && Math.abs(line.indexOf(a) - line.indexOf(b)) === 1)

test("between any two of the 54 stations there is a trip that makes sense", () => {
  const ids = Object.keys(stations)
  const times = ["06:25", "14:40", "19:50"] // early, midday without trains to GIFT City, after the last one
  const wrong: string[] = []
  let pairs = 0
  for (const from of ids) {
    for (const to of ids.filter((id) => id !== from)) {
      const time = times[pairs++ % times.length] // one each: all three for every pair would take too long
      if (!makesSense(trip(from, to, SUNDAY, time), from, to, time)) wrong.push(`${from} ${to} ${time}`)
    }
  }
  expect(pairs).toBe(54 * 53)
  expect(wrong).toEqual([])
}, 60_000) // some seconds, for 2,862 pairs

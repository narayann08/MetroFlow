/**
 * trip-tools.test.ts: being there by a time, choosing another train, riding together, how full a
 * train usually is, and the figures of the guide.
 */

import { expect, test } from "vitest"
import { blueLineHours, faresFrom, lineHours, nearAirport } from "../../lib/guide"
import { addMinutes } from "../../lib/format"
import { stationBoard } from "../../lib/metro-board"
import { usualCrowd } from "../../lib/metro-crowd"
import type { LineId } from "../../lib/metro-lines"
import { meetOnTrain, type Meeting } from "../../lib/metro-meet"
import { everyOfTrain, metroTrip, metroTripAt, metroTripBy, trainBefore, withTrain } from "../../lib/metro-trip"
import { stations } from "../../lib/metro/metroData"

const WEDNESDAY = "2026-12-23"

test("being there by a time: the last trains that arrive before it", () => {
  const trip = metroTripBy("thaltej", "paldi", WEDNESDAY, "10:00")!
  expect(trip.next).toHaveLength(3)
  expect(trip.arrives.every((time) => time <= "10:00")).toBe(true)
  expect(trip.best).toBe(2)
  expect(trip.legs[0].departs).toBe(trip.next[2])
  // the train after the last of these is too late
  expect(metroTrip("thaltej", "paldi", WEDNESDAY, trip.next[2])!.arrives[1] > "10:00").toBe(true)
  expect(metroTripBy("thaltej", "paldi", WEDNESDAY, "05:00")).toBeNull()
  // nobody can take a train that has already gone
  expect(metroTripBy("thaltej", "paldi", WEDNESDAY, "10:00", trip.next[2])!.next).toEqual([trip.next[2]])
  expect(metroTripAt("thaltej", "paldi", { kind: "arrive", date: WEDNESDAY, time: "10:00" }, WEDNESDAY, "10:30")).toBeNull()
  // the last one in time has left and is on its way: whoever sits in it still sees the trip
  const last = trip.next.at(-1)!
  expect(metroTripAt("thaltej", "paldi", { kind: "arrive", date: WEDNESDAY, time: "10:00" }, WEDNESDAY, addMinutes(last, 1))!.next.at(-1)).toBe(last)
})

test("being there by a time nobody can make any more: no train that has gone is offered", () => {
  // the last train that gets to GIFT City before three is there long before two
  const by = (time: string, now: string) => metroTripAt("paldi", "gift_city", { kind: "arrive", date: WEDNESDAY, time }, WEDNESDAY, now)
  expect(by("15:00", "14:00")).toBeNull()
  expect(metroTripBy("paldi", "gift_city", WEDNESDAY, "15:00")!.arrives.at(-1)! < "14:00").toBe(true)
  // the first one that does is there by its own minute
  const next = metroTrip("paldi", "gift_city", WEDNESDAY, "14:00")!
  expect(by(next.arrives[0], "14:00")!.next).toEqual([next.next[0]])
})

test("one train earlier, for more time at the change", () => {
  const trip = metroTrip("thaltej", "sector_1", WEDNESDAY, "09:30")!
  const before = trainBefore(trip, "thaltej", WEDNESDAY, "09:00")!
  expect(before < trip.next[0]).toBe(true)
  // the next train after that one is the trip's own
  const [hour, minute] = before.split(":").map(Number)
  expect(metroTrip("thaltej", "sector_1", WEDNESDAY, `${String(hour).padStart(2, "0")}:${String(minute + 1).padStart(2, "0")}`)!.next[0]).toBe(trip.next[0])
  expect(trainBefore(trip, "thaltej", WEDNESDAY, before)).toBeNull() // it leaves in this very minute
})

test("leaving at a time counts a train at that very minute", () => {
  const [time] = metroTrip("paldi", "apmc", WEDNESDAY, "09:00")!.next
  expect(metroTripAt("paldi", "apmc", { kind: "leave", date: WEDNESDAY, time }, "2026-12-20", "12:00")!.next[0]).toBe(time)
  expect(metroTripAt("paldi", "apmc", null, WEDNESDAY, "09:00")!.next[0]).toBe(time)
})

test("another of the next trains has its own steps and minutes", () => {
  const trip = metroTrip("thaltej", "sector_1", WEDNESDAY, "09:00")!
  const second = withTrain(trip, 1)
  expect(second.legs[0].departs).toBe(trip.next[1])
  expect(second.legs.at(-1)!.times.at(-1)).toBe(trip.arrives[1])
  expect(second.fare).toBe(trip.fare)
})

test("a train that is followed says the same frequency as its station", () => {
  for (const time of ["07:30", "17:03", "20:06", "22:30", "23:20"]) {
    const rows = stationBoard("old_high_court", WEDNESDAY, time).filter(({ line, isNextDay }) => line === "blue" && !isNextDay)
    expect(rows.length, time).toBeGreaterThan(0)
    for (const row of rows) expect(everyOfTrain(row.trainId), `${time} ${row.trainId}`).toBe(row.every)
  }
  const [red] = stationBoard("paldi", WEDNESDAY, "10:00")
  expect(everyOfTrain(red.trainId)).toBeNull()
})

test("two people meet on a platform both can reach, and ride on together", () => {
  const trip = metroTrip("thaltej", "sector_1", WEDNESDAY, "09:00")!
  const stops = trip.legs.reduce((sum, leg) => sum + leg.stops.length, 0)
  // someone who starts at the same station rides all the way along
  expect(meetOnTrain("thaltej", "thaltej", trip.legs, WEDNESDAY, "09:00")).toMatchObject({ trip: null, stops })
  const meeting = meetOnTrain("kalupur", "thaltej", trip.legs, WEDNESDAY, "09:00") as Meeting
  expect(meeting.start.id).toBe("kalupur")
  const there = meeting.trip!.legs.at(-1)!.times.at(-1)!
  expect(there < meeting.time).toBe(true)
  expect(meeting.trip!.legs.at(-1)!.stops.at(-1)!.id).toBe(meeting.station.id)
  expect(meeting.stops).toBeLessThan(stops)
  // from the end of the trip there is nothing to ride along for, and at the last minute nobody can come
  expect(meetOnTrain("sector_1", "thaltej", trip.legs, WEDNESDAY, "09:00")).toBe("end")
  expect(meetOnTrain("paldi", "thaltej", trip.legs, WEDNESDAY, "23:50")).toBeNull()
})

test("someone further up the line stays at their own station: the same train comes past", () => {
  const { legs } = metroTrip("thaltej", "sector_1", WEDNESDAY, "09:00")!
  const first = meetOnTrain("thaltej_gam", "thaltej", legs, WEDNESDAY, "08:30") as Meeting
  expect(first).toMatchObject({ trip: null, station: { id: "thaltej_gam" } })
  // also in the very minute in which it leaves there
  expect(meetOnTrain("thaltej_gam", "thaltej", legs, WEDNESDAY, first.time)).toEqual(first)
  expect(first.time < legs[0].departs).toBe(true)
  // the train after the change comes past Paldi before the first one gets on
  const second = meetOnTrain("paldi", "thaltej", legs, WEDNESDAY, "08:30") as Meeting
  expect(second).toMatchObject({ trip: null, station: { id: "paldi" } })
  expect(second.time < legs[1].departs).toBe(true)
})

test("someone who can't be at any stop of the trip in time gets on where the same train comes past earlier", () => {
  const { legs } = metroTrip("motera_stadium", "infocity", WEDNESDAY, "12:15")!
  const meeting = meetOnTrain("kalupur", "motera_stadium", legs, WEDNESDAY, "11:45") as Meeting
  expect(meeting).toMatchObject({ station: { id: "old_high_court" }, isOnPlatform: false, stops: legs[0].stops.length })
  expect(meeting.time < legs[0].departs).toBe(true)
  expect(meeting.trip!.legs.at(-1)!.times.at(-1)! < meeting.time).toBe(true)
  // with more time they meet on the platform where the first one gets on
  expect(meetOnTrain("kalupur", "motera_stadium", legs, WEDNESDAY, "11:00")).toMatchObject({ station: { id: "motera_stadium" }, isOnPlatform: true })
  // and with less there is no way any more
  expect(meetOnTrain("kalupur", "motera_stadium", legs, WEDNESDAY, "12:00")).toBeNull()
})

test("how full a train usually is: the rush in the middle of the city, not at its ends", () => {
  const trainAt = (time: string) => metroTrip("shahpur", "gheekanta", WEDNESDAY, time)!.legs[0]
  const [rush, noon] = [trainAt("09:00"), trainAt("13:00")]
  expect(usualCrowd(rush.trainId, "shahpur", WEDNESDAY, rush.departs)).toBe("full")
  expect(usualCrowd(noon.trainId, "shahpur", WEDNESDAY, noon.departs)).toBe("some")
  expect(usualCrowd(rush.trainId, "thaltej_gam", WEDNESDAY, "09:00")).toBe("quiet")
  expect(usualCrowd("no such train", "shahpur", WEDNESDAY, "09:00")).toBeNull()
})

test("every fare from a station: each other station once, and the same as on a trip", () => {
  const groups = faresFrom(stations.paldi)
  expect(groups.flatMap((group) => group.stations)).toHaveLength(53)
  const fares = groups.map(({ fare }) => fare)
  expect(fares).toEqual([...fares].sort((a, b) => a - b))
  const toThaltej = groups.find((group) => group.stations.includes(stations.thaltej))!
  expect(toThaltej.fare).toBe(metroTrip("paldi", "thaltej", WEDNESDAY, "09:00")!.fare)
})

test("first and last trains from both ends of a line, and the Blue Line's hours", () => {
  const [west, east] = lineHours("blue", "Mon-Fri", "2026-12-26") // a Saturday: the next weekday counts
  expect([west.from.id, east.from.id]).toEqual(["thaltej_gam", "vastral_gam"])
  expect(west.first < "07:00" && west.last > "21:00").toBe(true)
  // "about" with every time that GMRC doesn't print, on whichever line
  const abouts = (line: LineId) => lineHours(line, "Mon-Fri", WEDNESDAY).map(({ isFirstAbout, isLastAbout }) => [isFirstAbout, isLastAbout])
  expect(abouts("blue")).toEqual([[true, true], [true, true]])
  expect(abouts("red")).toEqual([[false, true], [true, true]])
  expect([...abouts("green"), ...abouts("purple")].flat()).not.toContain(true)
  expect(blueLineHours("Mon-Fri").find(({ from }) => from === "08:00")).toEqual({ from: "08:00", until: "11:00", every: "5 to 6" })
  expect(blueLineHours("Sunday").map(({ every }) => every)).toEqual(["20", "12", "20"])
})

test("the stations nearest to the airport, the nearest first", () => {
  const near = nearAirport(4)
  expect(near).toHaveLength(4)
  expect(near[0].metres).toBeLessThan(near[3].metres)
})

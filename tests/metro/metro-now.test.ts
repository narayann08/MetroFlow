/**
 * metro-now.test.ts: what the page shows about this moment: one train with all its stops,
 * and the four lines at a glance.
 */

import { expect, test } from "vitest"
import { stationBoard } from "../../lib/metro-board"
import { linesNow } from "../../lib/metro-now"
import { trainRun } from "../../lib/metro-run"
import { trainsAt } from "../../lib/metro-trains"

const WEDNESDAY = "2026-12-23"
const at = (time: string) => new Date(`${WEDNESDAY}T${time}:20+05:30`)

test("every train on the map has a run: past stops behind it, the next one ahead", () => {
  let seen = 0
  for (const time of ["06:45", "08:30", "12:00", "17:40", "22:15", "23:20"]) {
    for (const { id, towards } of trainsAt(at(time))) {
      const run = trainRun(id, at(time))!
      expect(run.at, id).toBeGreaterThanOrEqual(0)
      const times = run.stops.map((stop) => stop.time)
      expect([...times].sort()).toEqual(times)
      expect(run.stops.at(-1)!.station.name === towards || run.at === run.stops.length - 1, id).toBe(true) // at the end it may turn round
      if (run.at > 0) expect(times[run.at - 1] <= time, `${id} ${time}`).toBe(true)
      if (!run.train.isStopped) expect(times[run.at] >= time, `${id} ${time}`).toBe(true)
      seen++
    }
  }
  expect(seen).toBeGreaterThan(60)
  expect(trainRun("no-such-train", at("12:00"))).toBeNull()
})

test("the train a station waits for is on the map and gets there when the board says", () => {
  let running = 0
  for (const stationId of ["paldi", "old_high_court", "vadaj", "kalupur", "gnlu"]) {
    for (const row of stationBoard(stationId, WEDNESDAY, "17:40")) {
      const run = trainRun(row.trainId, at("17:40"))
      if (!run) continue // it hasn't left its first station yet
      const stop = run.stops.findIndex(({ station }) => station.id === stationId)
      expect(run.stops[stop].time).toBe(row.next[0])
      expect(stop).toBeGreaterThanOrEqual(run.at) // it hasn't been there yet
      running++
    }
  }
  expect(running).toBeGreaterThan(8)
})

test("the lines at a glance: GMRC's frequency for the hour, and the trains on each line's track", () => {
  const everyAt = (time: string) => Object.fromEntries(linesNow(at(time), WEDNESDAY, time).map(({ line, every }) => [line, every?.every ?? null]))
  expect(everyAt("09:00")).toEqual({ blue: "5 to 6", red: "12", green: "24", purple: "49" })
  expect(everyAt("12:00")).toEqual({ blue: "10", red: "12", green: "24", purple: null }) // a bus to GIFT City by day
  expect(everyAt("17:00")).toEqual({ blue: "5 to 6", red: "12", green: "24", purple: "57" })
  expect(everyAt("22:30")).toEqual({ blue: "20", red: "20", green: null, purple: null })
  expect(everyAt("03:00")).toEqual({ blue: null, red: null, green: null, purple: null })
  for (const time of ["03:00", "09:00", "12:00", "17:40", "22:30"]) {
    const lines = linesNow(at(time), WEDNESDAY, time)
    expect(lines.reduce((sum, { trains }) => sum + trains, 0)).toBe(trainsAt(at(time)).length)
    for (const { line, trains, every } of lines) if (trains > 0) expect(every, `${line} ${time}`).not.toBeNull()
  }
  expect(linesNow(at("12:00"), WEDNESDAY, "12:00")[0].ends).toEqual(["Thaltej Gam", "Vastral Gam"])
})

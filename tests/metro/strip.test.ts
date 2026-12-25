/** The drawn lines (lib/metro-strip.ts): every train of the map is on one, in its place. */

import { describe, expect, it } from "vitest"
import { stationBoard } from "../../lib/metro-board"
import { LINE_IDS } from "../../lib/metro-lines"
import { approachTo, beforeStart, trainsOnStrip } from "../../lib/metro-strip"
import { trainsAt } from "../../lib/metro-trains"
import { lineStations } from "../../lib/metro/segmentTimings"

const at = (time: string) => new Date(`2026-12-28T${time}+05:30`) // a Monday

describe("trains on a line drawn from end to end", () => {
  it("has every train of the map once, between the two ends, facing the way it goes", () => {
    for (const time of ["06:40:00", "10:05:30", "17:40:10", "22:50:00"]) {
      const trains = trainsAt(at(time))
      const drawn = LINE_IDS.flatMap((line) => trainsOnStrip(line, trains).map((train) => ({ line, ...train })))
      expect(drawn.map(({ id }) => id).sort()).toEqual(trains.map(({ id }) => id).sort())
      for (const { line, id, place, isForward } of drawn) {
        expect(place).toBeGreaterThanOrEqual(0)
        expect(place).toBeLessThanOrEqual(1)
        const { from, to } = trains.find((train) => train.id === id)!.between
        expect(isForward).toBe(lineStations[line].indexOf(to) > lineStations[line].indexOf(from))
      }
    }
  })
})

describe("the next train on its way to a station", () => {
  it("comes closer stop by stop until it stands there, then it is gone", () => {
    const [north] = stationBoard("usmanpura", "2026-12-28", "17:40")
    const seen: number[] = []
    for (let second = 0; second < 25 * 60; second += 10) {
      const approach = approachTo("usmanpura", north.trainId, new Date(at("17:40:00").getTime() + second * 1000))
      if (!approach) continue
      expect(approach.stops.at(-1)!.id).toBe("usmanpura")
      expect(approach.stops.length).toBeGreaterThanOrEqual(5)
      expect(approach.place).toBeGreaterThanOrEqual(0)
      expect(approach.place).toBeLessThanOrEqual(1)
      seen.push(approach.away)
    }
    expect(seen.length).toBeGreaterThan(0)
    expect(seen).toEqual([...seen].sort((a, b) => b - a))
    expect(seen.at(-1)).toBe(0)
  })

  it("is nothing for a train that starts there or doesn't run", () => {
    const [first] = stationBoard("apmc", "2026-12-28", "17:40")
    expect(approachTo("apmc", first.trainId, at("17:40:00"))).toBeNull()
    expect(approachTo("paldi", "no-such-train", at("17:40:00"))).toBeNull()
  })

  it("stands there until its minute is over, as the list beside it says", () => {
    const [north] = stationBoard("usmanpura", "2026-12-28", "17:40")
    expect(approachTo("usmanpura", north.trainId, at(`${north.next[0]}:59`))).toMatchObject({ away: 0, place: 1 })
    expect(approachTo("usmanpura", north.trainId, new Date(at(`${north.next[0]}:59`).getTime() + 1000))).toBeNull()
  })

  it("waits at its first station until it leaves", () => {
    const [first] = stationBoard("usmanpura", "2026-12-28", "05:00")
    const waiting = beforeStart("usmanpura", first.trainId, at("05:00:00"))!
    expect(waiting.stops.at(-1)!.id).toBe("usmanpura")
    expect(waiting.time < first.next[0]).toBe(true)
    expect(beforeStart("usmanpura", first.trainId, at(`${waiting.time}:00`))).toBeNull() // it is on its way
    expect(beforeStart(waiting.from.id, first.trainId, at("05:00:00"))).toBeNull() // nothing comes to where it starts
  })
})

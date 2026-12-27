/**
 * metro-measure.test.ts: a phone in a train finds out how late it is. The phone is put where the
 * timetable had the train some minutes ago, which is where a late train is.
 */

import { expect, test } from "vitest"
import { goesOtherWay, secondsLate, trainsHere } from "../../lib/metro-measure"
import { endedRun, trainRun, waitingRun } from "../../lib/metro-run"
import { trainsAt } from "../../lib/metro-trains"
import { stations } from "../../lib/metro/metroData"

const at = (time: string) => new Date(`2026-12-23T${time}+05:30`)
/** A stop takes up to 70 seconds, and to a phone every moment of it looks the same. */
const EXACT_SECONDS = 90
/** About 40 metres to the north: no phone is exact. */
const NEARBY = 0.00036

test("a phone in any train measures how late it is, also when its position isn't exact", () => {
  for (const time of ["07:15:20", "12:40:00", "18:10:45", "21:30:10"]) {
    for (const late of [-120, 0, 180, 540]) {
      for (const train of trainsAt(new Date(at(time).getTime() - late * 1000))) {
        const measured = secondsLate(train.id, { lat: train.lat + NEARBY, lon: train.lon }, at(time))
        if (train.isStopped) continue // at its last stop it can stand for ten minutes
        expect(measured, `${train.id} ${time} ${late}`).not.toBeNull()
        expect(Math.abs(measured! - late), `${train.id} ${time} ${late}`).toBeLessThanOrEqual(EXACT_SECONDS)
      }
    }
  }
})

test("a late train is where it should have been that long ago, and gets everywhere that much later", () => {
  const now = at("18:10:00")
  const id = trainsAt(now).find(({ line, isStopped }) => line === "red" && !isStopped)!.id
  const [onTime, late] = [trainRun(id, now)!, trainRun(id, now, 180)!]
  expect(late.train).toEqual(trainRun(id, at("18:07:00"))!.train)
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  late.stops.forEach(({ time }, index) => expect(minutes(time) - minutes(onTime.stops[index].time)).toBe(3))
  // the others stay where the timetable has them
  const [before, after] = [trainsAt(now), trainsAt(now, { trainId: id, seconds: 180 })]
  expect(after).toHaveLength(before.length)
  for (const train of before) if (train.id !== id) expect(after).toContainEqual(train)
  expect(after.find((train) => train.id === id)).toEqual(late.train)
})

test("away from the track, or where this train can't be, nothing is measured", () => {
  const train = trainsAt(at("18:10:00")).find(({ line, isStopped }) => line === "red" && !isStopped)!
  expect(secondsLate(train.id, { lat: 23.05, lon: 72.45 }, at("18:10:00"))).toBeNull() // Bopal, far from the line
  expect(secondsLate(train.id, { lat: train.lat, lon: train.lon }, at("19:10:00"))).toBeNull() // an hour ago
  expect(secondsLate("no such train", { lat: train.lat, lon: train.lon }, at("18:10:00"))).toBeNull()
})

test("at the first station the train that waits there is found, not only the one that has just come in", () => {
  const waiting = "RED-SB-022_Mon-Fri" // leaves Koteshwar Road at 14:39
  const [lat, lon] = stations.koteshwar_road.coordinates
  for (const time of ["14:34:10", "14:36:00", "14:38:50", "14:39:10"]) {
    expect(trainsHere({ lat, lon }, at(time)).map(({ id }) => id), time).toContain(waiting)
  }
  expect(waitingRun(waiting, at("14:36:00"))).toMatchObject({ at: 0, train: { isStopped: true } })
  expect(waitingRun(waiting, at("14:33:00"))).toBeNull() // too early, it may not be there yet
  expect(waitingRun(waiting, at("14:39:00"))).toBeNull() // from here on it is on the map
  expect(waitingRun("no such train", at("14:36:00"))).toBeNull()
})

test("a train that stands at its last stop is not called late for that", () => {
  // the 3:40 pm from Vastral Gam gets to Thaltej Gam at 4:25 pm. The map has it for a moment longer, its passengers for a few minutes.
  const [lat, lon] = stations.thaltej_gam.coordinates
  // from 4:30 pm on the next train, due at 4:35 pm, would be nearer to its time
  for (const time of ["16:25:20", "16:26:10", "16:29:00", "16:30:01", "16:34:30"]) {
    const found = trainsHere({ lat: lat + NEARBY, lon }, at(time)).filter(({ towards }) => towards === "Thaltej Gam")
    expect(found, time).toEqual([{ id: "vastral_gam-Mon-Fri-15:40", line: "blue", towards: "Thaltej Gam", seconds: 0, isAtEnd: true }])
    const run = trainRun(found[0].id, at(time)) ?? endedRun(found[0].id, at(time))
    expect(run).toMatchObject({ at: run!.stops.length - 1, train: { isStopped: true } })
    expect(run!.stops.at(-1)!.time).toBe("16:25")
  }
  expect(trainsHere({ lat, lon }, at("16:35:10")).find(({ isAtEnd }) => isAtEnd)!.id).toBe("vastral_gam-Mon-Fri-15:50")
  expect(endedRun("vastral_gam-Mon-Fri-15:40", at("16:24:00"))).toBeNull()
  expect(endedRun("vastral_gam-Mon-Fri-15:40", at("16:46:00"))).toBeNull()
  expect(endedRun("no such train", at("16:26:00"))).toBeNull()
  // while it rides, a late train is still late
  const riding = trainsAt(at("18:10:00")).find(({ line, isStopped }) => line === "red" && !isStopped)!
  expect(trainsHere({ lat: riding.lat, lon: riding.lon }, at("18:14:00")).find(({ id }) => id === riding.id)!.seconds).toBeGreaterThan(200)
})

test("a phone that rides the other way is noticed within minutes, one in a late or a standing train is not", () => {
  const start = at("18:10:00")
  const after = (seconds: number) => new Date(start.getTime() + seconds * 1000)
  // northwards from Paldi, taken for the train southwards that is there at about the same time
  const [north, south] = [trainsAt(start).find(({ id }) => id === "L3-NB-036_Mon-Fri")!, "L3-SB-031_Mon-Fri"]
  const measured = (trainId: string, seconds: number) => {
    const phone = trainsAt(after(seconds)).find(({ id }) => id === north.id)!
    return { seconds: secondsLate(trainId, phone, after(seconds)), moment: after(seconds) }
  }
  for (let seconds = 20; seconds <= 600; seconds += 20) {
    const [first, last] = [measured(north.id, 0), measured(north.id, seconds)]
    expect(goesOtherWay({ ...first, seconds: first.seconds! }, { ...last, seconds: last.seconds! }), `${seconds}`).toBe(false)
  }
  const wrong = Array.from({ length: 31 }, (_, index) => measured(south, index * 20))
  const isFound = wrong.some((last) => last.seconds === null || goesOtherWay({ ...wrong[0], seconds: wrong[0].seconds! }, { ...last, seconds: last.seconds }))
  expect(wrong[0].seconds).not.toBeNull()
  expect(isFound).toBe(true)
  expect(goesOtherWay({ seconds: 0, moment: start }, { seconds: 300, moment: after(300) })).toBe(false) // it stands still
})

test("the trains a phone can be in: one for each end, the real one among them", () => {
  const now = at("18:10:00")
  for (const train of trainsAt(now).filter(({ isStopped }) => !isStopped)) {
    const found = trainsHere({ lat: train.lat, lon: train.lon }, now)
    expect(found.map(({ id }) => id), train.id).toContain(train.id)
    expect(new Set(found.map(({ towards }) => towards)).size).toBe(found.length)
  }
  const [lat, lon] = stations.paldi.coordinates
  expect(trainsHere({ lat, lon }, now).map(({ towards }) => towards)).toContain("APMC")
  expect(trainsHere({ lat, lon }, at("03:00:00"))).toEqual([])
  expect(trainsHere({ lat: 23.05, lon: 72.45 }, now)).toEqual([])
})

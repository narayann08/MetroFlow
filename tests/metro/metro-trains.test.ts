/**
 * metro-trains.test.ts: the trains on the map are on the track, move without jumping or
 * vanishing, and are named after the line they are on.
 */

import { describe, expect, test } from "vitest"
import { linePath, trackThrough, trainsAt, type MetroTrain, type TrackPoint } from "../../lib/metro-trains"
import { LINE_IDS, type LineId } from "../../lib/metro-lines"
import { stations } from "../../lib/metro/metroData"
import { lineStations } from "../../lib/metro/segmentTimings"

const WEDNESDAY = "2026-12-23"
const SATURDAY = "2026-12-26"
const SUNDAY = "2026-12-27"
const at = (date: string, time: string) => new Date(`${date}T${time}+05:30`)

/** Every moment of a day with trains in it, this many seconds apart. */
function* moments(date: string, seconds: number) {
  const end = at(date, "23:59:59").getTime()
  for (let time = at(date, "06:00:00").getTime(); time < end; time += seconds * 1000) yield new Date(time)
}

const M_PER_DEG = 111_200
const toMetres = ([lat, lon]: TrackPoint) => ({ x: lon * M_PER_DEG * Math.cos((23.1 * Math.PI) / 180), y: lat * M_PER_DEG })
function metresBetween(a: TrackPoint, b: TrackPoint) {
  const [from, to] = [toMetres(a), toMetres(b)]
  return Math.hypot(to.x - from.x, to.y - from.y)
}
function metresFromPath(point: TrackPoint, path: TrackPoint[]) {
  const p = toMetres(point)
  let nearest = Infinity
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [toMetres(path[i - 1]), toMetres(path[i])]
    const lengthSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
    const along = lengthSq === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / lengthSq))
    nearest = Math.min(nearest, Math.hypot(p.x - a.x - along * (b.x - a.x), p.y - a.y - along * (b.y - a.y)))
  }
  return nearest
}
const place = (train: MetroTrain): TrackPoint => [train.lat, train.lon]
const linesAt = (moment: Date) => new Set(trainsAt(moment).map((train) => train.line))
const blueIds = (moment: Date) => trainsAt(moment).filter((train) => train.line === "blue").map((train) => train.id)

describe("which trains run", () => {
  test("weekday noon: the Blue, Red and Yellow Lines", () => {
    expect(linesAt(at(WEDNESDAY, "12:00:00"))).toEqual(new Set(["blue", "red", "green"]))
  })

  test("the Purple Line has a train when one is due at GIFT City", () => {
    expect(linesAt(at(WEDNESDAY, "07:38:00"))).toContain("purple")
  })

  test("a train has the colour of where it ends all the way, whatever track it is on", () => {
    const seen = new Set<string>()
    for (const moment of moments(WEDNESDAY, 300)) for (const { line, towards, endLine } of trainsAt(moment)) seen.add(`${towards}: ${endLine}, on ${line}`)
    expect([...seen].sort()).toEqual([
      "APMC: red, on green",
      "APMC: red, on purple",
      "APMC: red, on red",
      "GIFT City: purple, on green",
      "GIFT City: purple, on purple",
      "GIFT City: purple, on red",
      "Koteshwar Road: red, on red",
      "Mahatma Mandir: green, on green",
      "Mahatma Mandir: green, on red",
      "Thaltej Gam: blue, on blue",
      "Vastral Gam: blue, on blue",
    ])
  })

  test("nothing at 3 am", () => {
    for (const day of [WEDNESDAY, SATURDAY, SUNDAY]) expect(trainsAt(at(day, "03:00:00"))).toEqual([])
  })

  test("Sunday has trains on the same lines, but fewer of them on the Blue Line", () => {
    expect(linesAt(at(SUNDAY, "12:00:00"))).toEqual(new Set(["blue", "red", "green"]))
    expect(blueIds(at(SUNDAY, "09:30:00")).length).toBeLessThan(blueIds(at(WEDNESDAY, "09:30:00")).length)
  })

  test("the weekday Blue Line runs as late as on Saturday", () => {
    for (const time of ["23:00:00", "23:20:00", "23:40:00"]) {
      expect(blueIds(at(WEDNESDAY, time)).length).toBeGreaterThan(0)
      expect(blueIds(at(WEDNESDAY, time))).toHaveLength(blueIds(at(SATURDAY, time)).length)
    }
  })
})

describe("where they are", () => {
  test("on the track of the line they are named after, all day", () => {
    const paths = Object.fromEntries(LINE_IDS.map((line) => [line, linePath(line)])) as Record<LineId, TrackPoint[]>
    let furthest = 0
    for (const moment of moments(WEDNESDAY, 60)) {
      for (const train of trainsAt(moment)) furthest = Math.max(furthest, metresFromPath(place(train), paths[train.line]))
    }
    expect(furthest).toBeLessThan(100)
  })

  // The times are whole minutes, so the fastest piece comes out at 101 km/h: 140 m in 5 seconds.
  test.each([WEDNESDAY, SATURDAY, SUNDAY])("no train jumps, turns away from its way or vanishes on %s", (date) => {
    const before = new Map<string, MetroTrain>()
    const gone = new Set<string>()
    const faults: string[] = []
    for (const moment of moments(date, 5)) {
      const now = new Map(trainsAt(moment).map((train) => [train.id, train]))
      for (const [id, train] of now) {
        const when = `${id} at ${moment.toISOString()}`
        if (gone.has(id)) faults.push(`${when} came back`)
        const last = before.get(id)
        if (!last) continue
        const moved = metresBetween(place(last), place(train))
        if (moved > 150) faults.push(`${when} jumped ${Math.round(moved)} m`)
        if (moved < 40) continue
        const [from, to] = [toMetres(place(last)), toMetres(place(train))]
        const way = (Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI
        const off = Math.abs(((train.bearing - way + 540) % 360) - 180)
        if (off > 60) faults.push(`${when} points ${Math.round(off)} degrees off`)
      }
      for (const id of before.keys()) if (!now.has(id)) gone.add(id)
      before.clear()
      for (const [id, train] of now) before.set(id, train)
    }
    expect(faults).toEqual([])
  })
})

describe("what they are called", () => {
  /** The lines a train is on during its trip, in order, with the stations it stops at on each. */
  function tripOf(towards: string) {
    const first = [...moments(WEDNESDAY, 60)].flatMap((moment) => trainsAt(moment)).find((train) => train.towards === towards)!
    const lines = new Map<LineId, Set<string>>()
    for (const moment of moments(WEDNESDAY, 15)) {
      const train = trainsAt(moment).find((other) => other.id === first.id)
      if (!train) continue
      const stops = lines.get(train.line) ?? new Set()
      if (train.isStopped) stops.add(train.nextStop)
      lines.set(train.line, stops)
    }
    return lines
  }

  test("a GIFT City train is on the Red, then the Yellow, then the Purple Line", () => {
    const lines = tripOf("GIFT City")
    expect([...lines.keys()]).toEqual(["red", "green", "purple"])
    expect(lines.get("red")).toContain("Old High Court")
    expect(lines.get("green")).toContain("Koba Circle")
    expect([...lines.get("purple")!]).toEqual(["GNLU", "PDEU", "GIFT City"])
  })

  test("a Gandhinagar train is on the Red, then the Yellow Line", () => {
    expect([...tripOf("Mahatma Mandir").keys()]).toEqual(["red", "green"])
  })

  test("a moving train says the station it gets to next", () => {
    for (const train of trainsAt(at(WEDNESDAY, "12:00:00")).filter((other) => !other.isStopped)) {
      let time = at(WEDNESDAY, "12:00:00").getTime()
      let later: MetroTrain | undefined = train
      while (later && !later.isStopped) later = trainsAt(new Date((time += 5000))).find((other) => other.id === train.id)
      expect(later?.nextStop).toBe(train.nextStop)
    }
  })
})

describe("the track", () => {
  const ENDS: [LineId, string, string][] = [
    ["blue", "thaltej_gam", "vastral_gam"],
    ["red", "apmc", "koteshwar_road"],
    ["green", "koteshwar_road", "mahatma_mandir"],
    ["purple", "gnlu", "gift_city"],
  ]
  test.each(ENDS)("the %s line goes from %s to %s, past all its stations", (line, first, last) => {
    const path = linePath(line)
    expect(metresBetween(path[0], stations[first].coordinates)).toBeLessThan(100)
    expect(metresBetween(path[path.length - 1], stations[last].coordinates)).toBeLessThan(100)
    for (const id of lineStations[line]) expect(metresFromPath(stations[id].coordinates, path)).toBeLessThan(100)
  })

  test("a trip the other way is the same track backwards", () => {
    const there = trackThrough(["koba_gam", "gnlu", "pdpu"])
    expect(trackThrough(["pdpu", "gnlu", "koba_gam"]).slice(0, 5)).toEqual([...there].reverse().slice(0, 5))
  })

  test("stations that are not neighbours get a straight line", () => {
    expect(trackThrough(["apmc", "gift_city"])).toEqual([stations.apmc.coordinates, stations.gift_city.coordinates])
  })
})

/**
 * metro-link.test.ts: what a link to the page opens, and the link for what the page shows.
 */

import { expect, test } from "vitest"
import { metroPath, readMetroLink, TOPICS, VIEWS } from "../../lib/metro-link"
import { stations } from "../../lib/metro/metroData"

const NOTHING = { view: "trains", station: null, from: null, to: null, when: null, train: null, late: null, topic: null }

test("a link opens the station or the trip it names", () => {
  expect(readMetroLink("")).toEqual(NOTHING)
  expect(readMetroLink("?station=paldi")).toEqual({ ...NOTHING, station: "paldi" })
  expect(readMetroLink("?from=thaltej&to=paldi")).toEqual({ ...NOTHING, view: "trip", from: "thaltej", to: "paldi" })
  expect(readMetroLink("?to=paldi")).toEqual({ ...NOTHING, view: "trip", to: "paldi" })
})

test("a link can hold a time, a train, a view and a page of the guide", () => {
  expect(readMetroLink("?from=thaltej&to=paldi&leave=2026-12-26T08:30").when).toEqual({ kind: "leave", date: "2026-12-26", time: "08:30" })
  expect(readMetroLink("?from=thaltej&to=paldi&arrive=2026-12-26T10:00").when).toEqual({ kind: "arrive", date: "2026-12-26", time: "10:00" })
  expect(readMetroLink("?station=paldi&train=T1")).toEqual({ ...NOTHING, station: "paldi", train: "T1" })
  expect(readMetroLink("?view=commute").view).toBe("commute")
  expect(readMetroLink("?guide=fares")).toEqual({ ...NOTHING, view: "guide", topic: "fares" })
})

test("a bad link chooses nothing", () => {
  expect(readMetroLink("?station=surat&from=toString&to=__proto__")).toEqual(NOTHING)
  expect(readMetroLink("?from=paldi&to=paldi")).toMatchObject({ from: null, to: null })
  expect(readMetroLink("?from=nowhere&to=paldi")).toMatchObject({ from: null, to: "paldi" })
  expect(readMetroLink("?guide=weather&view=nothing")).toEqual(NOTHING)
  for (const time of ["", "tomorrow", "2026-13-45T08:30", "2027-02-31T08:30", "2026-12-26T25:00", "2026-12-26T8:30"]) {
    expect(readMetroLink(`?from=thaltej&to=paldi&leave=${time}`).when, time).toBeNull()
  }
})

test("a link can say how late its train is, and since when", () => {
  const late = { minutes: 3, date: "2026-12-26", time: "18:12" }
  expect(readMetroLink("?train=T1&late=3&seen=2026-12-26T18:12").late).toEqual(late)
  expect(metroPath({ train: "T1", late })).toBe("/?train=T1&late=3&seen=2026-12-26T18:12")
  expect(readMetroLink("?train=T1&late=-2&seen=2026-12-26T18:12").late).toEqual({ ...late, minutes: -2 })
  for (const bad of ["?late=3&seen=2026-12-26T18:12", "?train=T1&late=3", "?train=T1&late=99&seen=2026-12-26T18:12", "?train=T1&late=x&seen=2026-12-26T18:12"]) {
    expect(readMetroLink(bad).late, bad).toBeNull()
  }
  expect(metroPath({ late })).toBe("/")
})

test("the path for a choice, which reads back as the same choice", () => {
  expect(metroPath({})).toBe("/")
  expect(metroPath(readMetroLink(""))).toBe("/")
  expect(metroPath({ station: "paldi" })).toBe("/?station=paldi")
  const trip = { ...NOTHING, view: "trip", from: "thaltej", to: "paldi", when: { kind: "leave", date: "2026-12-26", time: "08:30" } } as const
  expect(metroPath(trip)).toBe("/?from=thaltej&to=paldi&leave=2026-12-26T08:30")
  const links = [
    ...Object.keys(stations).map((station) => ({ ...NOTHING, station })),
    ...VIEWS.map((view) => ({ ...NOTHING, view })),
    ...TOPICS.map((topic) => ({ ...NOTHING, view: "guide" as const, topic })),
    ...[trip, { ...NOTHING, view: "commute" as const, train: "Red Line 1/2", late: { minutes: -1, date: "2026-12-26", time: "08:30" } }],
  ]
  for (const link of links) expect(readMetroLink(metroPath(link as Parameters<typeof metroPath>[0]).slice(1))).toEqual(link)
})

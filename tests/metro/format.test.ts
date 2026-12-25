/**
 * format.test.ts: times and fares as people say them.
 */

import { expect, test } from "vitest"
import { addMinutes, clock, clockInHour, escapeHtml, minutesUntil, rupees, wholeHour } from "../../lib/format"

test("times are said the 12-hour way, always with their minutes", () => {
  expect([clock("00:00"), clock("06:05"), clock("12:00"), clock("18:30")]).toEqual(["12:00\u00a0am", "6:05\u00a0am", "12:00\u00a0pm", "6:30\u00a0pm"])
  expect([wholeHour("00:00"), wholeHour("18:00"), clockInHour("18:05")]).toEqual(["12\u00a0am", "6\u00a0pm", "6:05"]) // in a timetable by the hour
  expect(minutesUntil("15:05", "14:40")).toBe(25)
})

test("minutes added to a time stay on the same day", () => {
  expect([addMinutes("10:58", 5), addMinutes("08:02", -3), addMinutes("23:40", 60), addMinutes("00:01", -3)]).toEqual(["11:03", "07:59", "23:59", "00:00"])
})

test("a fare has paise only when there are some", () => {
  expect([rupees(15), rupees(13.5)]).toEqual(["₹15", "₹13.50"])
})

test("a name with HTML in it stays text", () => {
  expect(escapeHtml('<img src="x"> & co')).toBe("&lt;img src=&quot;x&quot;&gt; &amp; co")
})

/**
 * format.test.ts: times and distances as people say them.
 */

import { expect, test } from "vitest"
import { aboutDistance, clock, escapeHtml, minutesUntil } from "../../lib/format"

test("times are said the 12-hour way", () => {
  expect([clock("00:00"), clock("06:05"), clock("12:00"), clock("18:30")]).toEqual(["12\u00a0am", "6:05\u00a0am", "12\u00a0pm", "6:30\u00a0pm"])
  expect(minutesUntil("15:05", "14:40")).toBe(25)
})

test("distances are rounded, and never nothing", () => {
  expect([aboutDistance(3), aboutDistance(518), aboutDistance(1026), aboutDistance(1840)]).toEqual([
    ...["about 50\u00a0m", "about 500\u00a0m", "about 1\u00a0km", "about 1.8\u00a0km"],
  ])
})

test("a name with HTML in it stays text", () => {
  expect(escapeHtml('<img src="x"> & co')).toBe("&lt;img src=&quot;x&quot;&gt; &amp; co")
})

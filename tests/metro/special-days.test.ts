/**
 * special-days.test.ts: the days on which GMRC changes its trains have real dates and a text.
 */

import { expect, test } from "vitest"
import { addDays } from "../../lib/dates"
import { specialDates, specialDay } from "../../lib/special-days"
import { LANGUAGES } from "../../lib/words"

test("a special day has its text in each language, and other days have none", () => {
  const texts = LANGUAGES.map(({ id }) => specialDay("2026-12-19", id))
  expect(texts[0]).toContain("trains run until 12:30\u00a0am")
  expect(new Set(texts).size).toBe(LANGUAGES.length)
  expect(specialDay("2026-12-20", "en")).toBeNull()
})

test("every date is a real one, written like 2027-01-14, and stands there once", () => {
  for (const date of specialDates) expect(addDays(addDays(date, 1), -1), date).toBe(date)
  expect(new Set(specialDates).size).toBe(specialDates.length)
})

test("no text says today or tomorrow, as the page shows it on other days too", () => {
  for (const date of specialDates) expect(specialDay(date, "en")).not.toMatch(/\b(today|tonight|tomorrow)\b/i)
})

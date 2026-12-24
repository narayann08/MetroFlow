/**
 * holidays.test.ts: the list of public holidays has real dates, in order, and reaches far enough.
 */

import { expect, test } from "vitest"
import { addDays, todayIst } from "../../lib/dates"
import { publicHoliday } from "../../lib/holidays"

const daysFrom = (date: string, days: number) => Array.from({ length: days }, (_, day) => addDays(date, day))

test("a holiday has its name and other days have none", () => {
  expect(publicHoliday("2027-01-14")).toEqual({ en: "Uttarayan", gu: "ઉત્તરાયણ", hi: "उत्तरायण" })
  expect(publicHoliday("2027-10-29")?.en).toBe("Diwali (Deepavali)")
  expect(publicHoliday("2027-01-15")).toBeNull()
  expect(daysFrom("2027-01-01", 365).filter(publicHoliday)).toHaveLength(23)
})

test("every holiday has a name in Gujarati and in Hindi", () => {
  for (const { gu, hi } of daysFrom("2026-12-25", 400).flatMap((date) => publicHoliday(date) ?? [])) {
    expect(gu).toMatch(/^[\u0a80-\u0aff. -]+$/)
    expect(hi).toMatch(/^[\u0900-\u097f. -]+$/)
  }
})

test("the next holiday is known: if this fails, add another year to lib/holidays.ts", () => {
  expect(daysFrom(todayIst(), 90).filter(publicHoliday)).not.toHaveLength(0)
})

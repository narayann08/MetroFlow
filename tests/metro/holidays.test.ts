/**
 * holidays.test.ts: the list of public holidays has real dates, in order, and reaches far enough.
 */

import { expect, test } from "vitest"
import { addDays, todayIst } from "../../lib/dates"
import { publicHoliday } from "../../lib/holidays"

const daysFrom = (date: string, days: number) => Array.from({ length: days }, (_, day) => addDays(date, day))

test("a holiday has its name and other days have none", () => {
  expect(publicHoliday("2027-01-14")).toBe("Uttarayan")
  expect(publicHoliday("2027-10-29")).toBe("Diwali (Deepavali)")
  expect(publicHoliday("2027-01-15")).toBeNull()
  expect(daysFrom("2027-01-01", 365).filter(publicHoliday)).toHaveLength(23)
})

test("the next holiday is known: if this fails, add another year to lib/holidays.ts", () => {
  expect(daysFrom(todayIst(), 90).filter(publicHoliday)).not.toHaveLength(0)
})

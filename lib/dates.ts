/**
 * dates.ts: today's date and the time in India, whatever the visitor's own time zone.
 *
 * Dates are "YYYY-MM-DD" strings and times "HH:MM". Date strings are added up as UTC dates, so
 * no daylight-saving shift can move them.
 */

const IST_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }) // en-CA = YYYY-MM-DD
const IST_TIME = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

/** Today's date in India, e.g. "2027-01-20". */
export function todayIst(now: Date = new Date()): string {
  return IST_DATE.format(now)
}

/** The time in India right now, e.g. "18:24". */
export function timeIst(now: Date = new Date()): string {
  return IST_TIME.format(now)
}

/** "2027-01-20" + 2 -> "2027-01-22". */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** "2026-12-26" -> "Saturday 26 December", in the page's language. The digits stay 0 to 9. */
export function longDate(isoDate: string, language: string): string {
  const format = new Intl.DateTimeFormat(`${language}-IN-u-nu-latn`, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
  return format.format(new Date(`${isoDate}T00:00:00Z`))
}

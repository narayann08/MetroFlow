/**
 * format.ts: how times and fares are written on screen.
 */

/** Keeps a number and its unit on one line: "8:15 pm", "12 min", "250 m". */
export const NBSP = "\u00a0"

/** "18:05" -> "6:05", in a list that stands beside "6 pm" already. */
export function clockInHour(hhmm: string): string {
  const [hours, minutes] = hhmm.split(":")
  return `${Number(hours) % 12 || 12}:${minutes}`
}

/**
 * "18:30" -> "6:30 pm", "18:00" -> "6:00 pm", "00:00" -> "12:00 am".
 * Every time on screen goes through here. It always has its minutes, so that times in a list stand
 * under each other. The space before am/pm is a non-breaking one, so a line never ends with "8:00"
 * and starts with "pm".
 */
export const clock = (hhmm: string) => `${clockInHour(hhmm)}${NBSP}${Number(hhmm.slice(0, 2)) < 12 ? "am" : "pm"}`

/** "18:00" -> "6 pm": an hour of the day, not the minute a train leaves. */
export const wholeHour = (hhmm: string) => clock(hhmm).replace(":00", "")

/** "every 10 min" -> "Every 10 min", at the start of a line. Gujarati and Hindi have no capitals. */
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** 15 -> "₹15", 13.5 -> "₹13.50". */
export const rupees = (amount: number) => `₹${Number.isInteger(amount) ? amount : amount.toFixed(2)}`

/** GMRC takes 10% off a fare that is paid with a National Common Mobility Card. */
export const withCard = (fare: number) => fare * 0.9

/** Makes a text safe inside HTML we write ourselves (Leaflet's markers). React does this by itself. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

/** Minutes from now until a time later the same day, both "HH:MM". */
export function minutesUntil(time: string, now: string): number {
  const minutes = (at: string) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3))
  return minutes(time) - minutes(now)
}

/** Minutes from midnight as a time: 1085 -> "18:05". */
export const toTime = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

/** "10:58" + 5 -> "11:03". It stays on the same day: "23:59" is the latest. */
export const addMinutes = (time: string, minutes: number) => toTime(Math.max(0, Math.min(minutesUntil(time, "00:00") + minutes, 23 * 60 + 59)))

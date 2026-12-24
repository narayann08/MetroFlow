/**
 * format.ts: how times, fares and distances are written on screen.
 */

/** Keeps a number and its unit on one line: "8 pm", "12 min", "250 m". */
export const NBSP = "\u00a0"

/**
 * "18:30" -> "6:30 pm", "18:00" -> "6 pm", "00:00" -> "12 am".
 * Every time on screen goes through here, so the site reads times the way people say them.
 * The space before am/pm is a non-breaking one, so a line never ends with "8" and starts "pm".
 */
export function clock(hhmm: string): string {
  const [hours, minutes] = hhmm.split(":").map(Number)
  const suffix = hours < 12 ? "am" : "pm"
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return minutes === 0 ? `${hour12}${NBSP}${suffix}` : `${hour12}:${String(minutes).padStart(2, "0")}${NBSP}${suffix}`
}

/** "every 10 min" -> "Every 10 min", at the start of a line. Gujarati and Hindi have no capitals. */
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** 15 -> "₹15", 13.5 -> "₹13.50". */
export const rupees = (amount: number) => `₹${Number.isInteger(amount) ? amount : amount.toFixed(2)}`

/**
 * 518 -> "about 500 m", 1026 -> "about 1 km": a straight line between two places. To the
 * nearest 50 m, because the way there is longer than the line anyway.
 */
export function aboutDistance(metres: number): string {
  if (metres >= 975) return `about ${Math.round(metres / 100) / 10}${NBSP}km`
  return `about ${Math.max(50, Math.round(metres / 50) * 50)}${NBSP}m`
}

/** Makes a text safe inside HTML we write ourselves (Leaflet's markers). React does this by itself. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

/** Minutes from now until a time later the same day, both "HH:MM". */
export function minutesUntil(time: string, now: string): number {
  const minutes = (at: string) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3))
  return minutes(time) - minutes(now)
}

/** "10:58" + 5 -> "11:03". It stays on the same day: "23:59" is the latest. */
export function addMinutes(time: string, minutes: number): string {
  const at = Math.max(0, Math.min(minutesUntil(time, "00:00") + minutes, 23 * 60 + 59))
  return `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`
}

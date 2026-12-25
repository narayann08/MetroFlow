/**
 * metro-frequency.ts: how often trains run on each line, by day and hour.
 *
 * Why it exists: Gujarat Metro (GMRC) prints times only for the trains to and from Gandhinagar
 * and GIFT City. For the Blue Line and the Red Line's other trains there is only this chart, so
 * metro-gmrc-trains.ts works their times out from it.
 *
 * From GMRC's chart of December 2026. When GMRC changes it, change it here:
 * https://www.gujaratmetrorail.com/wp-content/uploads/2026/12/GMRCL-Train-Timings-Frequency-1-scaled.png
 */

import type { LineId } from "./metro-lines"

/** Minutes between trains in the rush (8 to 11 am, 5 to 8 pm) and at other hours. */
const EVERY: Record<string, { rush: string; other: string }> = {
  "Mon-Fri": { rush: "5 to 6", other: "10" },
  Saturday: { rush: "10", other: "12" },
  Sunday: { rush: "12", other: "12" },
}
/** Before 7 am and after 10 pm, on every day. */
const EVERY_EARLY_AND_LATE = "20"

/** "5 to 6" (minutes) on a weekday at 17:30. `minutes` counts from midnight. */
export function blueLineEvery(dayType: string, minutes: number): string {
  const hour = Math.floor(minutes / 60)
  if (hour < 7 || hour >= 22) return EVERY_EARLY_AND_LATE
  const isRush = (hour >= 8 && hour < 11) || (hour >= 17 && hour < 20)
  return isRush ? EVERY[dayType].rush : EVERY[dayType].other
}

export interface LineFrequency {
  /** Minutes between trains: "12", or "5 to 6". */
  every: string
  /** GMRC gives only an average: the gaps between these trains differ a lot. */
  isAverage: boolean
}

/** GMRC's frequency for a line, from its first train until its last one is there, or null while none runs. */
export function lineEvery(line: LineId, dayType: string, minutes: number): LineFrequency | null {
  const at = (hour: number, minute: number) => hour * 60 + minute
  if (line === "blue" || line === "red") {
    if (minutes < at(6, line === "blue" ? 20 : 16) || minutes > at(23, 45)) return null
    return { every: line === "blue" ? blueLineEvery(dayType, minutes) : minutes < at(22, 0) ? "12" : "20", isAverage: false }
  }
  if (line === "green") {
    if (minutes < at(6, 40) || minutes > at(22, 10)) return null
    // after 8:15 pm only one more train leaves from either end, about an hour later
    return { every: minutes < at(8, 0) ? "40" : minutes <= at(20, 15) ? "24" : "60", isAverage: true }
  }
  if (minutes >= at(7, 36) && minutes <= at(10, 24)) return { every: "49", isAverage: true }
  return minutes >= at(16, 6) && minutes <= at(19, 19) ? { every: "57", isAverage: true } : null
}

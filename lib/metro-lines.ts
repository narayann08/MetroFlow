/**
 * metro-lines.ts: the four metro lines, with the name on the platform signs and a colour.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { LINE_COLORS } from "./metro/metroData"

/** "green" is the copied data's name for the Yellow Line. */
export type LineId = keyof typeof LINE_COLORS

export const LINE_IDS: LineId[] = ["blue", "red", "green", "purple"]

export const LINES: Record<LineId, { name: string; color: string }> = {
  blue: { name: "Blue Line", color: LINE_COLORS.blue },
  red: { name: "Red Line", color: LINE_COLORS.red },
  green: { name: "Yellow Line", color: LINE_COLORS.green },
  purple: { name: "Purple Line", color: LINE_COLORS.purple },
}

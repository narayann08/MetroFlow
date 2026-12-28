/**
 * metro-lines.ts: the four metro lines, with the name on the platform signs and a colour.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { LINE_COLORS, stations } from "./metro/metroData"

/** "green" is the copied data's name for the Yellow Line. */
export type LineId = keyof typeof LINE_COLORS

export const LINE_IDS: LineId[] = ["blue", "red", "green", "purple"]

const WHITE = "#ffffff"
const INK = "#0f2f38" // --foreground in globals.css

/** `on` is what can be read on the line's own colour: white, but dark on yellow. */
export const LINES: Record<LineId, { name: string; color: string; on: string }> = {
  blue: { name: "Blue Line", color: LINE_COLORS.blue, on: WHITE },
  red: { name: "Red Line", color: LINE_COLORS.red, on: WHITE },
  green: { name: "Yellow Line", color: LINE_COLORS.green, on: INK },
  purple: { name: "Purple Line", color: LINE_COLORS.purple, on: WHITE },
}

/**
 * The line on which a train to this station ends. The second car of a train has its colour, so on the
 * Red Line one to Gandhinagar has a yellow car, one to GIFT City a purple one, and one that ends at
 * Koteshwar Road a red one: of the two lines there, red comes first.
 */
export const lineOfEnd = (stationId: string): LineId => stations[stationId].lines[0]

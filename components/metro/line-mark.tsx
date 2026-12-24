/**
 * line-mark.tsx: how a metro line is drawn in words and lists: its name with a small bar in its
 * colour, and the track that runs down a list of stops. The name is always there: the colour
 * alone says nothing to someone who can't tell red from green.
 */

import { LINES, type LineId } from "@/lib/metro-lines"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

export function LineBar({ line, className }: { line: LineId; className?: string }) {
  return <span className={cn("inline-block h-1.5 w-4 shrink-0 rounded-full", className)} style={{ backgroundColor: LINES[line].color }} aria-hidden />
}

export function LineMark({ line, className }: { line: LineId; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      <LineBar line={line} />
      {LINES[line].name}
    </span>
  )
}

/** The line between two stops next to each other: they never share more than one. */
export const lineBetween = (from: Station, to: Station): LineId => from.lines.find((line) => to.lines.includes(line)) ?? from.lines[0]

interface RailProps {
  /** CSS colours of the track into this row and out of it, where a longer ride has one for each stop. Null where the track ends. */
  above: string | null
  below: string[] | null
  /** A small ring for a stop, a dark one for a place where someone gets on or off. */
  dot?: "stop" | "place"
  /** The train itself: standing at this stop, or on its way from the one above. */
  train?: { color: string; isAtStop: boolean }
  className?: string
}

/** One row's piece of the track. Rows without a gap between them make one line. */
export function Rail({ above, below, dot, train, className }: RailProps) {
  return (
    // --stop: how far down the row its stop is, the middle of the first line of text
    <span className={cn("relative w-4 shrink-0 [--stop:12px]", className)} aria-hidden>
      {above && <span className="absolute top-0 left-1/2 h-[var(--stop)] w-1 -translate-x-1/2" style={{ backgroundColor: above }} />}
      {below && (
        <span className="absolute top-[var(--stop)] bottom-0 left-1/2 flex w-1 -translate-x-1/2 flex-col">
          {[...new Set(below)].map((color) => (
            <span key={color} className="basis-0" style={{ backgroundColor: color, flexGrow: below.filter((other) => other === color).length }} />
          ))}
        </span>
      )}
      {dot && (
        <span
          className={cn(
            "absolute top-[var(--stop)] left-1/2 -translate-1/2 rounded-full bg-card",
            dot === "place" ? "size-3.5 border-[3px] border-foreground" : "size-2.5 border-2",
          )}
          style={dot === "stop" ? { borderColor: below?.[0] ?? above ?? undefined } : undefined}
        />
      )}
      {train && (
        // the same shape as on the map, pointing the way it goes
        <span
          className={cn(
            "absolute left-1/2 z-10 flex h-[26px] w-4 -translate-1/2 items-end overflow-hidden rounded-t-[4px] rounded-b-[7px] border-2 border-white bg-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.3)]",
            train.isAtStop ? "top-[var(--stop)]" : "top-0",
          )}
        >
          <span className="h-[42%] w-full rounded-b-[5px]" style={{ backgroundColor: train.color }} />
        </span>
      )}
    </span>
  )
}

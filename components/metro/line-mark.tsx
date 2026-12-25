/**
 * line-mark.tsx: how a metro line is drawn in words and lists: its name on a small sign in its
 * colour, and the track that runs down a list of stops. The name is always there: the colour
 * alone says nothing to someone who can't tell red from green.
 */

import { useText } from "@/hooks/use-text"
import { LINES, type LineId } from "@/lib/metro-lines"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

export function LineMark({ line, className }: { line: LineId; className?: string }) {
  const text = useText()
  const { color, on } = LINES[line]
  return (
    <span className={cn("inline-block rounded-sm px-1.5 pt-0.5 leading-[22px] font-semibold whitespace-nowrap [&:lang(hi)]:pt-[3px] [&:lang(hi)]:leading-[21px]", className)} style={{ backgroundColor: color, color: on }}>
      {text.lines[line]}
    </span>
  )
}

/** The line between two stops next to each other: they never share more than one. */
export const lineBetween = (from: Station, to: Station): LineId => from.lines.find((line) => to.lines.includes(line)) ?? from.lines[0]

interface RailProps {
  /** CSS colours of the track into this row and out of it, where a longer ride has one for each stop. Null where the track ends. */
  above: string | null
  below: string[] | null
  /** A small dot for a stop, a dark ring for a place where someone gets on or off. */
  dot?: "stop" | "place"
  /** The train itself: standing at this stop, or this far (0 to 1) on its way from the one above. */
  train?: { color: string; way: number }
  className?: string
}

/** One row's piece of the track. Rows without a gap between them make one line. */
export function Rail({ above, below, dot, train, className }: RailProps) {
  return (
    // --stop: how far down the row its stop is, the middle of the first line of text
    <span className={cn("relative w-5 shrink-0 [--stop:12px]", className)} aria-hidden>
      {above && <span className="absolute top-0 left-1/2 h-[var(--stop)] w-2 -translate-x-1/2" style={{ backgroundColor: above }} />}
      {below && (
        <span className="absolute top-[var(--stop)] bottom-0 left-1/2 flex w-2 -translate-x-1/2 flex-col">
          {[...new Set(below)].map((color) => (
            <span key={color} className="basis-0" style={{ backgroundColor: color, flexGrow: below.filter((other) => other === color).length }} />
          ))}
        </span>
      )}
      {dot && (
        <span
          className={cn(
            "absolute top-[var(--stop)] left-1/2 -translate-1/2 rounded-full bg-card",
            dot === "place" ? "size-5 border-4 border-foreground" : "size-3 border-[3px]",
          )}
          style={dot === "stop" ? { borderColor: below?.[0] ?? above ?? undefined } : undefined}
        />
      )}
      {/* the same train as on the map, pointing the way it goes. The row is as high as the way from the stop above. */}
      {train && (
        <span className="ride ride-down" style={{ transform: `translateY(${(train.way - 1) * 100}%)` }}>
          <b className="train train-down" style={{ "--c": train.color } as React.CSSProperties} />
        </span>
      )}
    </span>
  )
}

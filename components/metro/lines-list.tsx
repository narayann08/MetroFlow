/**
 * lines-list.tsx: the four metro lines from end to end. Its figures come from the timetable
 * (lines-now.tsx); until that has arrived, the same list stands there without them.
 */

import { LineMark } from "@/components/metro/line-mark"
import { Skeleton } from "@/components/ui/skeleton"
import { LINE_IDS, type LineId } from "@/lib/metro-lines"
import { stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { cn } from "@/lib/utils"

export interface LineFigures {
  /** "every 12 min", or that there are none now. */
  often: string
  hasTrains: boolean
  /** "3 trains", or null when that says nothing new. */
  running: string | null
  /** Under a line without trains: the first one, or the bus. */
  whyNone: string | null
}

function endsOf(line: LineId): string {
  const ids = lineStations[line]
  return `${stations[ids[0]].name} to ${stations[ids[ids.length - 1]].name}`
}

export function LinesList({ figures }: { figures: Record<LineId, LineFigures> | null }) {
  return (
    <section>
      <h2 tabIndex={-1} className="text-[17px] leading-6 font-semibold">
        The metro right now
      </h2>
      <ul className="readout mt-3 border-b border-border" aria-busy={figures === null}>
        {LINE_IDS.map((line) => {
          const now = figures?.[line]
          return (
            <li key={line} className="border-t border-border py-3">
              <div className="flex items-baseline justify-between gap-3">
                <LineMark line={line} className="text-[15px] leading-6 font-medium" />
                {now ? <span className={cn("shrink-0 text-sm", !now.hasTrains && "text-soft")}>{now.often}</span> : <Skeleton className="h-3.5 w-24" />}
              </div>
              <p className="flex items-baseline justify-between gap-3 text-[13px] leading-5 text-soft">
                <span>{endsOf(line)}</span>
                {now?.running && <span className="shrink-0">{now.running}</span>}
              </p>
              {now?.whyNone && <p className="mt-0.5 text-[13px] leading-5">{now.whyNone}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

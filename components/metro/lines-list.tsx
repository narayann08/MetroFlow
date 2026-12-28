/**
 * lines-list.tsx: the four metro lines, each drawn from end to end with its trains on it. The
 * trains and the figures come from the timetable (lines-now.tsx); until that has arrived, the
 * same list stands there without them.
 */

import type { CSSProperties } from "react"
import { LineMark } from "@/components/metro/line-mark"
import { LineStrip } from "@/components/metro/line-strip"
import { Skeleton } from "@/components/ui/skeleton"
import { useText } from "@/hooks/use-text"
import { LINE_IDS, lineOfEnd, LINES, type LineId } from "@/lib/metro-lines"
import type { StripTrain } from "@/lib/metro-strip"
import { type Station, stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"

const STOPS = Object.fromEntries(LINE_IDS.map((line) => [line, lineStations[line].map((id) => stations[id])])) as Record<LineId, Station[]>
const isChange = (station: Station) => !!station.isInterchange
/** Where the trains on the Red Line end, those of one colour together. On the Blue Line there is only one. */
const ENDS = [["apmc", "koteshwar_road"], ["mahatma_mandir"], ["gift_city"]]

/** What the second car of a train says, here and on the map. Screen readers skip it, as they do the drawn trains: they hear where each one goes. */
function TrainColours() {
  const text = useText()
  return (
    <div className="mt-1 text-sm text-soft" aria-hidden>
      <p>{text.trainColours}</p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
        {ENDS.map((ends) => (
          <li key={ends[0]} className="flex items-center gap-1.5">
            <span className="train-key">
              <b className="train" style={{ "--c": LINES.red.color, "--to": LINES[lineOfEnd(ends[0])].color } as CSSProperties} />
            </span>
            {ends.map((end) => text.name(stations[end])).join(` ${text.or} `)}
          </li>
        ))}
      </ul>
    </div>
  )
}

export interface LineFigures {
  /** "every 12 min", or that there are none now. */
  often: string
  /** "3 trains", or null when that says nothing new. */
  running: string | null
  /** Of a line without trains: when the first one leaves, or the bus. */
  whyNone: string | null
  trains: StripTrain[]
}

interface LinesListProps {
  figures: Record<LineId, LineFigures> | null
  onStation?: (stationId: string) => void
  onTrain?: (trainId: string) => void
}

export function LinesList({ figures, onStation, onTrain }: LinesListProps) {
  const text = useText()
  return (
    <section>
      <h2 tabIndex={-1} className="sign text-xl">
        {text.metroNow}
      </h2>
      <TrainColours />
      {/* the mouse finds the names by itself, and a screen reader says them */}
      <p className="mt-1 hidden text-sm text-soft pointer-coarse:block" aria-hidden>
        {text.fingerHint}
      </p>
      <ul className="readout mt-2 divide-y divide-border" aria-busy={figures === null}>
        {LINE_IDS.map((line) => {
          const now = figures?.[line]
          const stops = STOPS[line]
          return (
            <li key={line} className="py-3">
              <div className="flex items-baseline justify-between gap-3 text-base">
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                  <LineMark line={line} />
                  {now ? now.often : <Skeleton className="h-3.5 w-24" />}
                </span>
                {now?.running && <span className="shrink-0 text-soft">{now.running}</span>}
              </div>
              {now?.whyNone && <p className="mt-1 text-sm text-soft">{now.whyNone}</p>}
              <LineStrip stops={stops} trains={now?.trains ?? []} isRing={isChange} onStation={onStation} onTrain={onTrain} />
              <p className="flex justify-between gap-3 text-sm text-soft">
                <span>{text.name(stops[0])}</span>
                <span className="sr-only">, </span>
                <span>{text.name(stops[stops.length - 1])}</span>
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

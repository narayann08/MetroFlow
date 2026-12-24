/**
 * train-panel.tsx: one train of the map from its first stop to its last: where it is, its next
 * stop, and the time at each. It follows the timetable by itself until the train is at its end.
 */

import { ArrowLeft, ChevronDown } from "lucide-react"
import { useEffect, useState } from "react"
import { lineBetween, LineMark, Rail } from "@/components/metro/line-mark"
import { countdown, HowOften, said } from "@/components/metro/metro-steps"
import { timeIst, todayIst } from "@/lib/dates"
import { clock } from "@/lib/format"
import { LINES } from "@/lib/metro-lines"
import { linesNow } from "@/lib/metro-now"
import { trainRun, type TrainRun } from "@/lib/metro-run"
import { cn } from "@/lib/utils"

const CHECK_MS = 2000
const PASSED = "color-mix(in srgb, var(--foreground) 16%, var(--card))"

/** The train as it was last seen on the map, and the moment that was worked out. */
interface Seen {
  run: TrainRun | null
  isOver: boolean
  moment: Date
}

/** Once a train has reached its end it is off the timetable, but its stops stay on screen. */
function look(trainId: string, before: Seen | null): Seen {
  const moment = new Date()
  const run = trainRun(trainId, moment)
  const isAtEnd = run !== null && run.train.isStopped && run.at === run.stops.length - 1
  return { run: run ?? before?.run ?? null, isOver: run === null || isAtEnd, moment }
}

function WhereNow({ run, now, isBlue }: { run: TrainRun; now: string; isBlue: boolean }) {
  const { train, stops, at } = run
  const next = stops[train.isStopped ? at + 1 : at]
  return (
    <div className="readout mt-3" data-first>
      <p className="text-[19px] leading-7 font-semibold">
        {train.isStopped || at === 0 ? `At ${stops[at].station.name}` : `Between ${stops[at - 1].station.name} and ${stops[at].station.name}`}
      </p>
      <p className="text-sm leading-6">
        Next stop {next.station.name} {countdown(next.time, now, isBlue) ?? said(next.time, isBlue)}
      </p>
    </div>
  )
}

function Stops({ run, isOver, onStation }: { run: TrainRun; isOver: boolean; onStation: (id: string) => void }) {
  const [showsAll, setShowsAll] = useState(false)
  const { train, stops, at } = run
  const isBetween = !train.isStopped && !isOver
  // everything before the last stop it was at
  const passed = Math.max((isOver ? stops.length : at) - 1, 0)
  const hidden = showsAll || passed < 2 ? 0 : passed
  /** The track from this stop to the next one. */
  const colorAfter = (index: number) =>
    isOver || index < at - (isBetween ? 1 : 0) ? PASSED : LINES[lineBetween(stops[index].station, stops[index + 1].station)].color
  return (
    <>
      {passed > 1 && (
        <button
          type="button"
          className="mb-2 inline-flex items-center gap-1 rounded-[6px] text-sm font-medium transition-colors hover:text-accent pointer-coarse:min-h-11"
          aria-expanded={showsAll}
          onClick={() => setShowsAll(!showsAll)}
        >
          {showsAll ? "Hide" : "Show"} {passed} earlier stops
          <ChevronDown className={cn("size-4 text-muted-foreground", showsAll && "rotate-180")} strokeWidth={1.75} aria-hidden />
        </button>
      )}
      <ol className="readout text-sm leading-6" aria-label="Stops of this train">
        {stops.slice(hidden).map(({ station, time }, shown) => {
          const index = shown + hidden
          const isPassed = isOver || index < at
          return (
            <li key={station.id} aria-current={!isOver && index === at ? "step" : undefined} className="flex gap-3">
              <span className={cn("w-[58px] shrink-0 py-1.5 text-right text-[13px] pointer-coarse:py-2.5", isPassed && "text-muted-foreground")}>{clock(time)}</span>
              <Rail
                className="[--stop:18px] pointer-coarse:[--stop:22px]"
                above={index === 0 ? null : colorAfter(index - 1)}
                below={index === stops.length - 1 ? null : [colorAfter(index)]}
                dot="stop"
                train={!isOver && index === at ? { color: LINES[train.line].color, isAtStop: !isBetween } : undefined}
              />
              <button
                type="button"
                className={cn(
                  "min-w-0 flex-1 rounded-[6px] py-1.5 text-left transition-colors hover:text-accent pointer-coarse:py-2.5",
                  isPassed && "text-muted-foreground",
                  !isOver && index === at && "font-semibold",
                )}
                onClick={() => onStation(station.id)}
              >
                {station.name}
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}

interface TrainPanelProps {
  trainId: string
  /** "Back to Paldi": what the panel showed before. */
  backLabel: string
  onBack: () => void
  onStation: (stationId: string) => void
}

export function TrainPanel({ trainId, backLabel, onBack, onStation }: TrainPanelProps) {
  const [{ run, isOver, moment }, setSeen] = useState(() => look(trainId, null))
  useEffect(() => {
    const timer = setInterval(() => setSeen((before) => look(trainId, before)), CHECK_MS)
    return () => clearInterval(timer)
  }, [trainId])

  const isBlue = run?.train.line === "blue"
  const now = timeIst(moment)
  const every = isBlue && !isOver ? linesNow(moment, todayIst(moment), now).find(({ line }) => line === "blue")?.every?.every : null
  const end = run?.stops[run.stops.length - 1].station.name
  return (
    <section aria-label="One train">
      <button type="button" className="btn btn-ghost -ml-3 px-3 pointer-coarse:h-11" onClick={onBack}>
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        {backLabel}
      </button>
      <h2 tabIndex={-1} className="mt-2 text-[15px] leading-6">
        {run ? (
          <>
            <LineMark line={run.train.line} className="font-medium" /> towards {end}
          </>
        ) : (
          "This train"
        )}
      </h2>
      {run && !isOver ? (
        <WhereNow run={run} now={now} isBlue={isBlue} />
      ) : (
        <p data-first className="mt-3 text-[19px] leading-7 font-semibold">{end ? `This train has reached ${end}, its last stop.` : "This train isn't running now."}</p>
      )}
      {every && <HowOften every={every} className="mt-1" />}
      <p className="mt-2 text-[13px] leading-5 text-soft">
        Placed by the timetable. The real train can be early or late.
        {isBlue && " Blue Line times are approximate."}
      </p>
      {run && (
        <div className="mt-4 border-t border-border pt-4">
          <Stops run={run} isOver={isOver} onStation={onStation} />
        </div>
      )}
    </section>
  )
}

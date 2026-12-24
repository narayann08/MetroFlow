/**
 * train-panel.tsx: one train of the map from its first stop to its last: where it is, its next
 * stop, and the time at each. It follows the timetable by itself until the train is at its end.
 */

import { ArrowLeft, ChevronDown } from "lucide-react"
import { useEffect, useState } from "react"
import { lineBetween, Rail } from "@/components/metro/line-mark"
import { countdown, HowOften, said } from "@/components/metro/metro-steps"
import { BOARD, boardStyle } from "@/components/metro/station-sign"
import { TrainPicture } from "@/components/metro/train-picture"
import { timeIst, todayIst } from "@/lib/dates"
import { clock } from "@/lib/format"
import { LINES } from "@/lib/metro-lines"
import { linesNow } from "@/lib/metro-now"
import { placeInRun, trainRun, type TrainRun } from "@/lib/metro-run"
import { cn } from "@/lib/utils"

const CHECK_MS = 1000 // the same as the slide of a train in globals.css
const PICTURE_WIDTH = 134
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

/** Where the train is, in words and drawn: on the way from the stop at the left to the one at the right. */
function WhereNow({ run, now, isBlue }: { run: TrainRun; now: string; isBlue: boolean }) {
  const { train, stops, at } = run
  const isAtStop = train.isStopped || at === 0
  const [last, next] = isAtStop ? [stops[at], stops[at + 1]] : [stops[at - 1], stops[at]]
  const way = isAtStop ? 0 : placeInRun(run) - (at - 1)
  return (
    <div className="readout mt-1" data-first>
      <p className="sign text-[26px] leading-8 text-balance">{isAtStop ? `At ${last.station.name}` : `Between ${last.station.name} and ${next.station.name}`}</p>
      <p className="mt-1 text-[15px] leading-6">
        Next stop {next.station.name} {countdown(next.time, now, isBlue) ?? said(next.time, isBlue)}
      </p>
      <div className="mt-4" aria-hidden>
        <div className="relative h-7" style={{ marginRight: PICTURE_WIDTH }}>
          <div className="ride" style={{ transform: `translateX(${way * 100}%)` }}>
            <TrainPicture className="absolute left-full h-7" style={{ width: PICTURE_WIDTH }} />
          </div>
        </div>
        <div className="board-line -mx-[var(--side)] -mt-1">
          <span className="inset-x-0" />
          <i style={{ left: "calc(var(--side) + 7px)" }} />
          <i style={{ left: "calc(100% - var(--side) - 7px)" }} />
        </div>
        <div className="mt-1 flex justify-between gap-6 text-[15px] leading-5">
          <span>{last.station.name}</span>
          <span className="text-right">{next.station.name}</span>
        </div>
      </div>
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
          className="mb-2 inline-flex items-center gap-1 rounded-sm text-[15px] font-semibold transition-colors hover:text-accent pointer-coarse:min-h-11"
          aria-expanded={showsAll}
          onClick={() => setShowsAll(!showsAll)}
        >
          {showsAll ? "Hide" : "Show"} {passed} earlier stops
          <ChevronDown className={cn("size-4 text-muted-foreground", showsAll && "rotate-180")} strokeWidth={1.75} aria-hidden />
        </button>
      )}
      <ol className="readout text-[15px] leading-6" aria-label="Stops of this train">
        {stops.slice(hidden).map(({ station, time }, shown) => {
          const index = shown + hidden
          const isPassed = isOver || index < at
          return (
            <li key={station.id} aria-current={!isOver && index === at ? "step" : undefined} className="flex gap-3">
              <span className={cn("w-[64px] shrink-0 py-1.5 text-right pointer-coarse:py-2.5", isPassed && "text-muted-foreground")}>{clock(time)}</span>
              <Rail
                className="[--stop:18px] pointer-coarse:[--stop:22px]"
                above={index === 0 ? null : colorAfter(index - 1)}
                below={index === stops.length - 1 ? null : [colorAfter(index)]}
                dot="stop"
                train={!isOver && index === at ? { color: LINES[train.line].color, way: isBetween ? train.between.share : 1 } : undefined}
              />
              <button
                type="button"
                className={cn(
                  "min-w-0 flex-1 rounded-sm py-1.5 text-left transition-colors hover:text-accent pointer-coarse:py-2.5",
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

/** The board of a train that has left the timetable before it was ever seen. */
const NO_LINE = { "--board": "var(--ink)", backgroundColor: "var(--ink)", color: "#ffffff" } as React.CSSProperties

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
      <div className={cn(BOARD, "pt-2 pb-5")} style={run ? boardStyle(run.train.line) : NO_LINE}>
        <button type="button" className="btn -ml-3 px-3 pointer-coarse:h-11" onClick={onBack}>
          <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
          {backLabel}
        </button>
        <h2 tabIndex={-1} className="mt-2 text-[17px] leading-6 font-medium outline-none">
          {run ? `${LINES[run.train.line].name} towards ${end}` : "This train"}
        </h2>
        {run && !isOver ? (
          <WhereNow run={run} now={now} isBlue={isBlue} />
        ) : (
          <p data-first className="sign mt-1 text-[26px] leading-8">
            {end ? `This train has reached ${end}, its last stop.` : "This train isn't running now."}
          </p>
        )}
        {every && <HowOften every={every} className="mt-2 text-current" />}
      </div>
      <p className="mt-4 text-sm leading-5 text-soft">
        Placed by the timetable. The real train can be early or late.
        {isBlue && " Blue Line times are approximate."}
      </p>
      {run && (
        <div className="mt-4">
          <Stops run={run} isOver={isOver} onStation={onStation} />
        </div>
      )}
    </section>
  )
}

/**
 * train-panel.tsx: one train of the map from its first stop to its last: where it is, its next
 * stop, and the time at each. It follows the timetable by itself until the train is at its end, or
 * goes by what a phone in the train has measured.
 */

import { ArrowLeft, ChevronDown } from "lucide-react"
import { useEffect, useState, type CSSProperties } from "react"
import { lineBetween, Rail } from "@/components/metro/line-mark"
import { boardStyle } from "@/components/metro/line-tag"
import { countdown } from "@/components/metro/notes"
import { minutesLate, Ride } from "@/components/metro/on-train"
import { BOARD } from "@/components/metro/station-sign"
import { TrainPicture } from "@/components/metro/train-picture"
import { ShareLink } from "@/components/ui/share-link"
import { useRide } from "@/hooks/use-ride"
import { useText } from "@/hooks/use-text"
import { timeIst, todayIst } from "@/lib/dates"
import { clock } from "@/lib/format"
import { LINES } from "@/lib/metro-lines"
import type { Late } from "@/lib/metro-measure"
import { metroPath } from "@/lib/metro-link"
import { endedRun, placeInRun, trainRun, type TrainRun, waitingRun } from "@/lib/metro-run"
import { everyOfTrain, isAboutTrain } from "@/lib/metro-trip"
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
function look(trainId: string, late: number, before: Seen | null): Seen {
  const moment = new Date()
  const run = trainRun(trainId, moment, late) ?? waitingRun(trainId, moment)
  const isAtEnd = run !== null && run.train.isStopped && run.at === run.stops.length - 1
  return { run: run ?? before?.run ?? endedRun(trainId, moment), isOver: run === null || isAtEnd, moment }
}

/** Where the train is, in words and drawn: on the way from the stop at the left to the one at the right. */
function WhereNow({ run, now, isAbout, late }: { run: TrainRun; now: string; isAbout: boolean; late: Late | null }) {
  const text = useText()
  const { train, stops, at } = run
  const isAtStop = train.isStopped || at === 0
  const [last, next] = isAtStop ? [stops[at], stops[at + 1]] : [stops[at - 1], stops[at]]
  const way = isAtStop ? 0 : placeInRun(run) - (at - 1)
  const [lastName, nextName] = [text.name(last.station), text.name(next.station)]
  return (
    <div className="readout mt-1" data-first>
      <p className="sign text-2xl text-balance">{isAtStop ? text.at(lastName) : text.between(lastName, nextName)}</p>
      <p className="mt-1 text-base">{text.nextStop(nextName, countdown(next.time, now, isAbout, text) ?? text.said(next.time, isAbout))}</p>
      {late && <p className="text-base font-semibold">{text.late(minutesLate(late))}</p>}
      <div className="mt-4" aria-hidden>
        <div className="relative h-7" style={{ marginRight: PICTURE_WIDTH }}>
          <div className="ride" style={{ transform: `translateX(${way * 100}%)` }}>
            <TrainPicture to={LINES[train.endLine].color} className="absolute left-full h-7" style={{ width: PICTURE_WIDTH }} />
          </div>
        </div>
        <div className="board-line -mx-[var(--side)] -mt-1">
          <span className="inset-x-0" />
          <i style={{ left: "calc(var(--side) + 7px)" }} />
          <i style={{ left: "calc(100% - var(--side) - 7px)" }} />
        </div>
        <div className="mt-1 flex justify-between gap-6 text-base leading-5">
          <span>{lastName}</span>
          <span className="text-right">{nextName}</span>
        </div>
      </div>
    </div>
  )
}

function Stops({ run, isOver, onStation }: { run: TrainRun; isOver: boolean; onStation: (id: string) => void }) {
  const text = useText()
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
          className="mb-2 inline-flex items-center gap-1 rounded-sm text-base font-semibold transition-colors hover:text-accent pointer-coarse:min-h-11"
          aria-expanded={showsAll}
          onClick={() => setShowsAll(!showsAll)}
        >
          {text.earlierStops(passed, showsAll)}
          <ChevronDown aria-hidden />
        </button>
      )}
      <ol className="readout text-base" aria-label={text.thisTrain}>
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
                train={!isOver && index === at ? { color: LINES[train.line].color, to: LINES[train.endLine].color, way: isBetween ? train.between.share : 1 } : undefined}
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
                {text.name(station)}
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** The board of a train that has left the timetable before it was ever seen. */
const NO_LINE = { "--board": "var(--ink)", backgroundColor: "var(--ink)", color: "#ffffff" } as CSSProperties

interface TrainPanelProps {
  trainId: string
  /** How late a phone in the train has measured it to be: this one, or the one of whoever sent the link. */
  late: Late | null
  onLate: (late: Late | null) => void
  /** The visitor has said already that they are on this train. */
  isRiding: boolean
  /** "Back to Paldi": what the panel showed before. */
  backLabel: string
  onBack: () => void
  onStation: (stationId: string) => void
}

export function TrainPanel({ trainId, late, onLate, isRiding, backLabel, onBack, onStation }: TrainPanelProps) {
  const text = useText()
  const seconds = late?.seconds ?? 0
  const [{ run, isOver, moment }, setSeen] = useState(() => look(trainId, seconds, null))
  useEffect(() => {
    const timer = setInterval(() => setSeen((before) => look(trainId, seconds, before)), CHECK_MS)
    return () => clearInterval(timer)
  }, [trainId, seconds])
  const ride = useRide(trainId, isRiding, isOver, onLate)

  const isAbout = isAboutTrain(trainId)
  const now = timeIst(moment)
  const every = isOver ? null : everyOfTrain(trainId)
  const end = run && text.name(run.stops[run.stops.length - 1].station)
  const title = run && end ? text.ride(text.lines[run.train.line], end) : text.capital(text.thisTrain)
  return (
    <section aria-label={text.thisTrain} className="animate-fade">
      <div className={cn(BOARD, "-mt-4 rounded-t-2xl pt-2 pb-5 beside:-mt-5 beside:rounded-none")} style={run ? boardStyle(run.train.line) : NO_LINE}>
        <button type="button" className="btn btn-back pointer-coarse:h-11" onClick={onBack}>
          <ArrowLeft aria-hidden />
          {backLabel}
        </button>
        <h2 tabIndex={-1} className="mt-1 text-lg font-medium outline-none">
          {title}
        </h2>
        {run && !isOver ? (
          <WhereNow run={run} now={now} isAbout={isAbout} late={late} />
        ) : (
          <p data-first className="sign mt-1 text-2xl">
            {end ? text.reachedEnd(end) : text.notRunning}
          </p>
        )}
        {every && <p className="readout mt-2 text-base">{text.capital(text.every(every))}</p>}
      </div>
      {run && !isOver && (
        <div className="mt-4">
          <Ride status={ride.status} late={late} isAbout={isAbout} onStart={ride.start} onStop={ride.stop} />
        </div>
      )}
      {run && isOver && isAbout && <p className="mt-4 text-base text-soft">{text.approximate}</p>}
      {run && (
        <div className="mt-4">
          <Stops run={run} isOver={isOver} onStation={onStation} />
        </div>
      )}
      {run && !isOver && (
        <div className="mt-5">
          <ShareLink
            path={metroPath({ train: trainId, late: late && { minutes: minutesLate(late), date: todayIst(moment), time: late.seen } })}
            thing={text.thisTrain}
            message={late ? text.lateMessage(text.lines[run.train.line], end!, text.late(minutesLate(late))) : text.trainMessage(text.lines[run.train.line], end!)}
          />
        </div>
      )}
    </section>
  )
}

/**
 * on-train.tsx: for someone who sits in a train. "I'm on a train now" finds which one it can be,
 * and "I'm on this train" lets the phone measure how late it is (hooks/use-ride.ts).
 */

import { ChevronRight, LocateFixed, TrainFront } from "lucide-react"
import { useMemo } from "react"
import { type Position, useMyPosition } from "@/hooks/use-my-position"
import type { RideStatus } from "@/hooks/use-ride"
import { useText } from "@/hooks/use-text"
import { clock } from "@/lib/format"
import type { Late, TrainHere } from "@/lib/metro-measure"
import { cn } from "@/lib/utils"

export const minutesLate = (late: Late) => Math.round(late.seconds / 60)

interface FindMyTrainProps {
  /** From lib/metro-measure.ts, which comes with the timetable: null until then. */
  trainsHere: ((here: Position, moment: Date) => TrainHere[]) | null
  onTrain: (trainId: string) => void
}

/** On the start page: the trains that can be where the phone is now. */
export function FindMyTrain({ trainsHere, onTrain }: FindMyTrainProps) {
  const text = useText()
  const { isAsking, answer, find } = useMyPosition((here) => ({ here, moment: new Date() }), { isExact: true })
  const found = answer?.kind === "found" ? answer.found : null
  const trains = useMemo(() => (found && trainsHere ? trainsHere(found.here, found.moment) : []), [found, trainsHere])
  return (
    <div className="space-y-3">
      <button type="button" className="btn btn-secondary btn-tall w-full" aria-label={isAsking ? text.findingYou : text.onTrain} onClick={find}>
        <TrainFront className={isAsking ? "size-[18px] animate-pulse motion-reduce:animate-none" : "size-[18px]"} strokeWidth={2} aria-hidden />
        {text.onTrain}
      </button>
      <p role="status" className="text-[15px] leading-6 text-soft empty:hidden">
        {answer?.kind === "problem" && (answer.problem === "failed" ? text.weakPosition : text.noPosition[answer.problem])}
        {found && !trainsHere && text.loadingTimes}
        {answer?.kind === "found" && trainsHere && (trains.length > 0 ? text.whichTrain : answer.isRough ? text.weakPosition : text.noTrainHere)}
      </p>
      {trains.length > 0 && (
        <ul className="animate-fade border-t border-border">
          {trains.map((train) => (
            <li key={train.id} className="border-b border-border">
              <button type="button" className="group flex min-h-[52px] w-full items-center gap-3 py-2 text-left" onClick={() => onTrain(train.id)}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] leading-6 font-semibold group-hover:text-accent">{text.ride(text.lines[train.line], text.ends(train.towards))}</span>
                  <span className="readout block text-sm leading-5 text-soft">{text.late(Math.round(train.seconds / 60))}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface RideProps {
  status: RideStatus
  late: Late | null
  /** Blue Line: the times it is measured against are worked out, not printed. */
  isBlue: boolean
  onStart: () => void
  onStop: () => void
}

/** Under a train: where its place comes from, the timetable or a phone inside it, and the button to measure. */
export function Ride({ status, late, isBlue, onStart, onStop }: RideProps) {
  const text = useText()
  const isOn = status === "asking" || status === "measuring" || status === "weak" || status === "elsewhere"
  const hasLast = status === "weak" && late?.isOwn
  const notes: Partial<Record<RideStatus, string>> = {
    asking: text.findingYou,
    weak: hasLast ? text.goesOn : text.weakPosition,
    elsewhere: text.notThisTrain,
    denied: text.noPosition.denied,
    unsupported: text.noPosition.unsupported,
  }
  return (
    <div className="space-y-3">
      <p className="text-[15px] leading-[22px] text-soft">
        {late ? (late.isOwn ? text.measuredHere(clock(late.seen)) : text.measuredThere(clock(late.seen))) : text.placedByTimetable}
        {isBlue && ` ${text.approximate}`}
      </p>
      <p role="status" className={cn("text-[15px] leading-[22px] empty:hidden", status === "asking" || hasLast ? "text-soft" : "text-warning")}>
        {notes[status]}
      </p>
      <button type="button" className="btn btn-secondary btn-tall w-full" onClick={isOn ? onStop : onStart}>
        {!isOn && <LocateFixed className="size-[18px]" strokeWidth={2} aria-hidden />}
        {isOn ? text.stopMeasuring : text.onThisTrain}
      </button>
      {!isOn && <p className="text-sm leading-5 text-soft">{text.onThisTrainHint}</p>}
    </div>
  )
}

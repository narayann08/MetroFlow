/**
 * trip-answer.tsx: a trip between any two metro stations: when the next train leaves and gets
 * there, where it is now, and every step of the way (its parts are in metro-steps.tsx).
 */

import { ChevronRight } from "lucide-react"
import { ApproachStrip } from "@/components/metro/approach-strip"
import { Caution, GiftCityBus, headline, MetroSteps, StationName, TrainTimes, TripFacts } from "@/components/metro/metro-steps"
import { BOARD, boardStyle } from "@/components/metro/station-sign"
import { ShareLink } from "@/components/ui/share-link"
import { metroPath } from "@/lib/metro-link"
import type { MetroTrip } from "@/lib/metro-trip"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

/**
 * Planned times leave 3 minutes to change from the Blue Line, whose own times are estimates. Only
 * 8 trains a day go on to PDEU and GIFT City, so the next one can be hours later. After the last
 * train to the rest of Gandhinagar there is none at all.
 */
function LeaveEarlier({ trip, to }: { trip: MetroTrip; to: Station }) {
  if (!trip.startsOnBlue) return null
  if (to.lines.every((line) => line === "purple")) {
    return (
      <Caution>
        Few trains go to {to.name}, and Blue Line times are approximate. Take an earlier Blue Line train so you don&apos;t miss the change.
      </Caution>
    )
  }
  const isPastRedLine = to.lines.every((line) => line === "green" || line === "purple")
  if (!isPastRedLine || trip.next[0] !== trip.last) return null
  return (
    <Caution>
      This is the last train that gets you to {to.name} today, and Blue Line times are approximate. Take an earlier Blue Line train so you don&apos;t miss the
      change.
    </Caution>
  )
}

interface TripAnswerProps {
  trip: MetroTrip
  from: Station
  to: Station
  /** The time now, "HH:MM". */
  time: string
  /** The trains on the map now. */
  running: Set<string>
  onShowTrain: (trainId: string) => void
}

export function TripAnswer({ trip, from, to, time, running, onShowTrain }: TripAnswerProps) {
  const [{ trainId, lineId }] = trip.legs
  const isRunning = !trip.isNextDay && running.has(trainId)
  return (
    <section className="space-y-5" aria-label={`Trip from ${from.name} to ${to.name}`}>
      <div>
        <div className={cn(BOARD, "pt-5 pb-5")} style={boardStyle(lineId)} data-first>
          <h2 tabIndex={-1} className="sign readout text-[28px] outline-none sm:text-[30px]">
            {headline(trip, time)}
          </h2>
          <TrainTimes trip={trip} now={time} />
          {trip.isNextDay && <p className="mt-1 text-[15px]">Today&apos;s last train has gone</p>}
        </div>
        {isRunning && (
          <div className="relative -mx-4 border-b border-border px-4 pt-3 pb-4 transition-colors hover:bg-muted sm:-mx-6 sm:px-6">
            <ApproachStrip stationId={from.id} trainId={trainId} isAbout={trip.startsOnBlue} />
            {/* its area covers the whole row */}
            <button
              type="button"
              className="mt-1 inline-flex items-center gap-0.5 text-[15px] leading-6 font-semibold after:absolute after:inset-0"
              onClick={() => onShowTrain(trainId)}
            >
              Show this train
              <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
            </button>
          </div>
        )}
        <TripFacts trip={trip} from={from} to={to} className="mt-5" />
      </div>
      <LeaveEarlier trip={trip} to={to} />
      {[from.id, to.id].includes("gift_city") && <GiftCityBus />}
      <div className="border-t border-border pt-5">
        <MetroSteps
          trip={trip}
          start={
            <>
              Start at <StationName station={from} />
            </>
          }
          end={
            <>
              Get off at <StationName station={to} />
            </>
          }
        />
      </div>
      <ShareLink path={metroPath({ from: from.id, to: to.id })} thing="trip" message={`${from.name} to ${to.name} by metro: the next trains and every stop.`} />
    </section>
  )
}
